import { SectionLabel, StudioPanel } from "@/components/ui-primitives";

const steps = [
  "Analyze brand",
  "Pick angle",
  "Generate avatar",
  "Motion graphics",
  "Final video",
];

export function RenderTimeline({
  activeStep,
}: {
  activeStep: number;
}) {
  return (
    <StudioPanel>
      <SectionLabel>Production Line</SectionLabel>
      <div className="space-y-3">
        {steps.map((step, index) => {
          const isComplete = index < activeStep;
          const isActive = index === activeStep;

          return (
            <div
              key={step}
              className={`flex items-center gap-3 rounded-2xl border p-3 text-sm font-bold ${
                isActive
                  ? "border-[var(--foreground)] bg-white"
                  : "border-[var(--line)] bg-white/35 text-[var(--muted)]"
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs ${
                  isComplete || isActive
                    ? "bg-[var(--foreground)] text-white"
                    : "bg-white text-[var(--muted)]"
                }`}
              >
                {isComplete ? "✓" : index + 1}
              </span>
              {step}
            </div>
          );
        })}
      </div>
    </StudioPanel>
  );
}
