import { radius } from "@/components/ui/tokens";

const STEPS = ["Place", "Write", "Review"];

/** A bar per step. Filled bars are done, the labelled one is where you are. */
export function StepIndicator({ current }: { current: number }) {
  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-faint">
        Step {current} of {STEPS.length}
      </p>
      <ol className="mt-2 flex gap-2">
        {STEPS.map((label, index) => {
          const step = index + 1;
          const isCurrent = step === current;

          return (
            <li
              key={label}
              className="flex-1"
              aria-current={isCurrent ? "step" : undefined}
            >
              <div
                className={`h-1 transition-colors ${radius.round} ${
                  step <= current ? "bg-accent" : "bg-border"
                }`}
              />
              <p
                className={`mt-1.5 text-xs ${
                  isCurrent ? "font-semibold text-foreground" : "text-faint"
                }`}
              >
                {label}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
