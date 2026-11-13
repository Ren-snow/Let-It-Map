"use client";

import { Modal } from "./Modal";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";

/**
 * Ask before doing something, in one shape for the whole app: heading,
 * a sentence, whatever needs reviewing, then cancel and confirm.
 *
 * Closing is refused while the action is in flight — there is nothing useful
 * to go back to mid-request.
 */
export function ConfirmDialog({
  title,
  description,
  error,
  confirmLabel,
  pendingLabel,
  cancelLabel = "Cancel",
  isPending = false,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  error?: string | null;
  confirmLabel: string;
  pendingLabel: string;
  cancelLabel?: string;
  isPending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Modal onClose={isPending ? () => {} : onClose}>
      <div className="px-8 py-10">
        <h2 className="text-center font-serif text-xl tracking-tight text-foreground">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-center text-sm text-muted">{description}</p>
        )}

        {children && <div className="mt-6">{children}</div>}
        {error && <ErrorMessage className="mt-5">{error}</ErrorMessage>}

        <div className="mt-8 flex justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={onClose}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
