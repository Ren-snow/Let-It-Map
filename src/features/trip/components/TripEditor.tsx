"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, Plus, StickyNote, X } from "lucide-react";
import { api } from "@/lib/api/client";
import { PlaceSearchBox } from "@/components/map/PlaceSearchBox";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { TextArea } from "@/components/ui/TextArea";
import { TextField, fieldClass } from "@/components/ui/TextField";
import { radius } from "@/components/ui/tokens";
import { MAX_TRIP_DAYS, MAX_TRIP_STOPS } from "@/server/schema/trip";
import type { LocationInput } from "@/server/schema/location";
import type { TripStop } from "@/server/trip/types";
import type { PlaceDetails } from "@/types/common";
import { STAY_OPTIONS, stayLabel } from "../routeLinks";

/** Long enough to type a note without a save per keystroke. */
const SAVE_DELAY_MS = 700;

type DayRow = { kind: "day"; key: string };
type StopRow = {
  kind: "stop";
  key: string;
  place: LocationInput;
  stayMinutes: number | null;
  note: string | null;
  isNoteOpen: boolean;
};
/**
 * Days and stops in one list, each day header followed by its stops. Dragging
 * a stop past a header is what moves it to another day, so a single sortable
 * list does what nested ones would need a second drag model for.
 */
type Row = DayRow | StopRow;

type SaveState = "idle" | "saving" | "saved" | "error";

function initialRows(stops: TripStop[]): Row[] {
  if (stops.length === 0) return [{ kind: "day", key: "day-1" }];

  const rows: Row[] = [];
  let day = 0;
  for (const stop of stops) {
    while (day < stop.day) {
      day += 1;
      rows.push({ kind: "day", key: `day-${day}` });
    }
    rows.push({
      kind: "stop",
      key: stop.id,
      place: {
        placeId: stop.location.placeId,
        name: stop.location.name,
        address: stop.location.address,
        latitude: stop.location.latitude,
        longitude: stop.location.longitude,
      },
      stayMinutes: stop.stayMinutes,
      note: stop.note,
      isNoteOpen: false,
    });
  }
  return rows;
}

/** The plan as the API takes it: day numbers from the headers above each stop. */
function toStops(rows: Row[]) {
  let day = 0;
  const stops = [];
  for (const row of rows) {
    if (row.kind === "day") day += 1;
    else {
      stops.push({
        location: row.place,
        day,
        stayMinutes: row.stayMinutes,
        note: row.note,
      });
    }
  }
  return stops;
}

function SortableDay({
  row,
  day,
  canRemove,
  onRemove,
}: {
  row: DayRow;
  day: number;
  canRemove: boolean;
  onRemove: () => void;
}) {
  // A header holds its place: stops move around it, it is never picked up.
  const { setNodeRef, transform, transition } = useSortable({
    id: row.key,
    disabled: { draggable: true, droppable: false },
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className="flex items-center justify-between pb-2 pt-6 first:pt-0"
    >
      <h2 className="font-serif text-xl tracking-tight">Day {day}</h2>
      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground"
        >
          Remove day
        </button>
      )}
    </li>
  );
}

function SortableStop({
  row,
  number,
  onChange,
  onRemove,
}: {
  row: StopRow;
  number: number;
  onChange: (patch: Partial<StopRow>, save?: boolean) => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.key });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative mb-2 border border-border bg-surface p-3 ${radius.control} ${
        isDragging ? "z-10 shadow-lg" : ""
      }`}
    >
      <div className="flex items-start gap-2">
        {/* Only the handle starts a drag, so the rest of the card scrolls the
            page under a thumb like anything else. */}
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${row.place.name}`}
          className="-ml-1 cursor-grab touch-none p-1 text-faint active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <span
          className={`mt-0.5 flex h-6 min-w-6 shrink-0 items-center justify-center bg-accent px-1 text-xs font-semibold text-white ${radius.round}`}
        >
          {number}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{row.place.name}</p>
          {row.place.address !== row.place.name && (
            <p className="truncate text-xs text-muted">{row.place.address}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${row.place.name}`}
          className={`-mr-1 cursor-pointer p-1 text-faint transition-colors hover:bg-surface-alt hover:text-foreground ${radius.round}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 pl-14">
        <select
          aria-label={`Time at ${row.place.name}`}
          value={row.stayMinutes ?? ""}
          onChange={(e) =>
            onChange({
              stayMinutes: e.target.value === "" ? null : Number(e.target.value),
            })
          }
          className={`border border-border bg-background px-2 py-1 text-xs ${radius.control}`}
        >
          <option value="">How long?</option>
          {STAY_OPTIONS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {stayLabel(minutes)}
            </option>
          ))}
        </select>
        {!row.isNoteOpen && !row.note && (
          <button
            type="button"
            onClick={() => onChange({ isNoteOpen: true }, false)}
            className="inline-flex cursor-pointer items-center gap-1 text-xs text-muted transition-colors hover:text-foreground"
          >
            <StickyNote className="h-3.5 w-3.5" />
            Add note
          </button>
        )}
      </div>

      {(row.isNoteOpen || row.note) && (
        <textarea
          aria-label={`Note for ${row.place.name}`}
          value={row.note ?? ""}
          onChange={(e) => onChange({ note: e.target.value })}
          placeholder="Getting there, what to look for…"
          maxLength={500}
          rows={2}
          autoFocus={row.isNoteOpen && !row.note}
          className={`${fieldClass} mt-2 resize-none py-2 text-xs`}
        />
      )}
    </li>
  );
}

/**
 * Plans a trip in place. The places save themselves a moment after each
 * change, as one whole list, so there is no Save button to forget; the name
 * and description save when you leave the field.
 */
export function TripEditor({
  tripId,
  initialTitle,
  initialDescription,
  initialStops,
}: {
  tripId: string;
  initialTitle: string;
  initialDescription: string | null;
  initialStops: TripStop[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => initialRows(initialStops));
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  const saved = useRef({ title: initialTitle, description: initialDescription ?? "" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Row[] | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const nextKey = useRef(0);

  // Mouse and touch apart rather than one pointer sensor: a phone hands the
  // handle touch events, and the pointer sensor never saw a drag start there.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function newKey(prefix: string) {
    nextKey.current += 1;
    return `${prefix}-new-${nextKey.current}`;
  }

  async function saveStops(snapshot: Row[]) {
    setSaveState("saving");
    try {
      const response = await api.api.trips[":id"].stops.$put({
        param: { id: tripId },
        json: { stops: toStops(snapshot) },
      });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Could not save the trip");
      }
      // A newer edit is already waiting; its own save will report.
      if (!pending.current) setSaveState("saved");
      setError(null);
    } catch (e) {
      setSaveState("error");
      setError(e instanceof Error ? e.message : "Could not save the trip");
    }
  }

  /** Sends the latest list once typing pauses, one request at a time. */
  function flush(): Promise<void> {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const run = async () => {
      if (inFlight.current) await inFlight.current;
      const snapshot = pending.current;
      if (!snapshot) return;
      pending.current = null;
      inFlight.current = saveStops(snapshot);
      await inFlight.current;
      inFlight.current = null;
    };
    return run();
  }

  function commit(next: Row[], save = true) {
    setRows(next);
    if (!save) return;
    pending.current = next;
    setSaveState("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
  }

  async function saveDetails() {
    const next = { title: title.trim(), description: description.trim() };
    if (!next.title) {
      setTitle(saved.current.title);
      return;
    }
    if (
      next.title === saved.current.title &&
      next.description === saved.current.description
    ) {
      return;
    }
    try {
      const response = await api.api.trips[":id"].$put({
        param: { id: tripId },
        json: { title: next.title, description: next.description || null },
      });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Could not save the name");
      }
      saved.current = next;
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the name");
    }
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = rows.findIndex((row) => row.key === active.id);
    const to = rows.findIndex((row) => row.key === over.id);
    const next = arrayMove(rows, from, to);
    // Nothing may sit above Day 1.
    if (next[0].kind !== "day") return;
    commit(next);
  }

  function updateStop(key: string, patch: Partial<StopRow>, save = true) {
    commit(
      rows.map((row) =>
        row.key === key && row.kind === "stop" ? { ...row, ...patch } : row,
      ),
      save,
    );
  }

  function addPlace(dayKey: string, place: PlaceDetails) {
    const start = rows.findIndex((row) => row.key === dayKey);
    let end = start + 1;
    while (end < rows.length && rows[end].kind === "stop") end += 1;

    const stop: StopRow = {
      kind: "stop",
      key: newKey("stop"),
      place: {
        placeId: place.placeId,
        name: place.name,
        address: place.address,
        latitude: place.lat,
        longitude: place.lng,
      },
      stayMinutes: null,
      note: null,
      isNoteOpen: false,
    };
    commit([...rows.slice(0, end), stop, ...rows.slice(end)]);
    setAddingTo(null);
  }

  async function done() {
    await flush();
    await saveDetails();
    router.push(`/trips/${tripId}`);
    router.refresh();
  }

  const stopCount = rows.filter((row) => row.kind === "stop").length;
  const dayTotal = rows.filter((row) => row.kind === "day").length;

  // Numbers and day labels follow the list as it stands, mid-drag included.
  let day = 0;
  let number = 0;
  const items = rows.map((row, index) => {
    if (row.kind === "day") {
      day += 1;
      const isEmpty = rows[index + 1]?.kind !== "stop";
      const dayKey = row.key;
      return (
        <SortableDay
          key={row.key}
          row={row}
          day={day}
          canRemove={isEmpty && dayTotal > 1}
          onRemove={() => commit(rows.filter((r) => r.key !== dayKey), false)}
        />
      );
    }
    number += 1;
    return (
      <SortableStop
        key={row.key}
        row={row}
        number={number}
        onChange={(patch, save) => updateStop(row.key, patch, save)}
        onRemove={() => commit(rows.filter((r) => r.key !== row.key))}
      />
    );
  });

  // "Add a place" closes each day, after its last stop.
  const withAddButtons: React.ReactNode[] = [];
  rows.forEach((row, index) => {
    withAddButtons.push(items[index]);
    if (rows[index + 1]?.kind === "stop") return;
    let dayKey = row.key;
    for (let i = index; i >= 0; i -= 1) {
      if (rows[i].kind === "day") {
        dayKey = rows[i].key;
        break;
      }
    }
    withAddButtons.push(
      <li key={`add-${dayKey}`} className="mb-2">
        {addingTo === dayKey ? (
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <PlaceSearchBox
                id={`addTo-${dayKey}`}
                placeholder="Search for a place to add"
                onPick={(place) => addPlace(dayKey, place)}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAddingTo(null)}
              className="mt-1"
            >
              Cancel
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingTo(dayKey)}
            disabled={stopCount >= MAX_TRIP_STOPS}
            className={`flex w-full cursor-pointer items-center justify-center gap-1.5 border border-dashed border-border py-2.5 text-sm text-muted transition-colors hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50 ${radius.control}`}
          >
            <Plus className="h-4 w-4" />
            Add a place
          </button>
        )}
      </li>,
    );
  });

  return (
    <div>
      <div className="space-y-4">
        <TextField
          id="tripTitle"
          label="Name"
          value={title}
          maxLength={100}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => void saveDetails()}
        />
        <TextArea
          id="tripDescription"
          label="Description (optional)"
          value={description}
          maxLength={1000}
          rows={2}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() => void saveDetails()}
        />
      </div>

      {error && <ErrorMessage className="mt-4">{error}</ErrorMessage>}

      <DndContext
        id="trip-editor"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={rows.map((row) => row.key)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="mt-8">{withAddButtons}</ol>
        </SortableContext>
      </DndContext>

      <button
        type="button"
        onClick={() => commit([...rows, { kind: "day", key: newKey("day") }], false)}
        disabled={dayTotal >= MAX_TRIP_DAYS}
        className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="h-4 w-4" />
        Add day
      </button>

      {/* Sits above the tab bar, so finishing is always one tap away. */}
      <div
        className={`sticky bottom-[calc(var(--spacing-nav)+0.75rem)] mt-10 flex items-center justify-between gap-3 border border-border bg-surface p-3 shadow-lg ${radius.panel}`}
      >
        <p className="text-xs text-muted" aria-live="polite">
          {saveState === "saving"
            ? "Saving…"
            : saveState === "saved"
              ? "All changes saved"
              : saveState === "error"
                ? "Not saved"
                : `${stopCount} ${stopCount === 1 ? "place" : "places"}`}
        </p>
        <div className="flex gap-2">
          {saveState === "error" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                pending.current = rows;
                void flush();
              }}
            >
              Retry
            </Button>
          )}
          <Button type="button" size="sm" onClick={() => void done()}>
            <Check className="h-4 w-4" />
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
