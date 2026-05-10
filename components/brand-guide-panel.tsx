import type { BrandGuide, ProductBrief } from "@/lib/schemas";
import { Pill, SectionLabel, StudioPanel } from "@/components/ui-primitives";

export function BrandGuidePanel({
  brandGuide,
  productBrief,
}: {
  brandGuide?: BrandGuide;
  productBrief?: ProductBrief;
}) {
  if (!brandGuide || !productBrief) {
    return (
      <StudioPanel className="min-h-80">
        <SectionLabel>Brand Read</SectionLabel>
        <div className="flex h-56 items-center justify-center rounded-[1.5rem] border border-dashed border-[var(--line)] text-center text-sm text-[var(--muted)]">
          Enter a URL to extract product positioning and public brand signals.
        </div>
      </StudioPanel>
    );
  }

  const swatches = [
    ["Primary", brandGuide.colors.primary],
    ["Secondary", brandGuide.colors.secondary],
    ["Accent", brandGuide.colors.accent],
    ["Background", brandGuide.colors.background],
    ["Text", brandGuide.colors.text],
  ];
  const sourceHost = productBrief.sourceUrls[0]
    ? new URL(productBrief.sourceUrls[0]).hostname.replace(/^www\./, "")
    : undefined;

  return (
    <StudioPanel className="reveal">
      <SectionLabel>Brand Read</SectionLabel>
      <div>
        <h2 className="font-display text-4xl font-semibold leading-none">
          {productBrief.companyName}
        </h2>
        <p className="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
          {productBrief.productName}
        </p>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          {productBrief.productSummary}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-5 gap-2">
        {swatches.map(([label, color]) => (
          <div key={label}>
            <div
              className="h-16 rounded-2xl border border-black/10"
              style={{ background: color }}
              title={`${label}: ${color}`}
            />
            <p className="mt-2 truncate text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
              {color}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
            Typography
          </p>
          <p className="mt-2 text-sm font-semibold">
            {brandGuide.typography.headline} / {brandGuide.typography.body}
          </p>
        </div>

        {productBrief.researchBrief ? (
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
              Product Read
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              {productBrief.researchBrief}
            </p>
          </div>
        ) : null}

        {sourceHost ? (
          <p className="rounded-2xl bg-[#15130f]/[0.04] p-3 text-xs font-semibold text-[var(--muted)]">
            Researched from {sourceHost} product, docs, and launch signals.
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {brandGuide.toneOfVoice.map((tone) => (
            <Pill key={tone}>{tone}</Pill>
          ))}
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
            Messaging Patterns
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-[var(--muted)]">
            {brandGuide.messagingPatterns.map((pattern) => (
              <li key={pattern}>- {pattern}</li>
            ))}
          </ul>
        </div>
      </div>
    </StudioPanel>
  );
}
