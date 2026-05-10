import type { IntroScript, RenderResult } from "@/lib/schemas";
import { Button, SectionLabel, StudioPanel } from "@/components/ui-primitives";

export function VideoPreview({
  script,
  render,
  canRender,
  isRendering,
  onRender,
}: {
  script?: IntroScript;
  render?: RenderResult;
  canRender: boolean;
  isRendering: boolean;
  onRender: () => void;
}) {
  return (
    <StudioPanel>
      <SectionLabel>Final Cut</SectionLabel>
      <div className="overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[#15130f]">
        {render?.videoUrl ? (
          <video
            src={render.videoUrl}
            controls
            className="aspect-video w-full bg-black object-contain"
          />
        ) : (
          <div className="flex aspect-video flex-col items-center justify-center p-8 text-center text-white">
            <p className="font-display text-4xl font-semibold">
              {script?.titleCard ?? "Your branded demo reel appears here"}
            </p>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/65">
              Generate the avatar intro, then render a branded motion graphics
              video with avatar PIP choreography.
            </p>
          </div>
        )}
      </div>

      {script ? (
        <div className="mt-5 rounded-2xl bg-white/45 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
            Intro Script
          </p>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
            {script.presenterScript}
          </p>
        </div>
      ) : null}

      <Button
        type="button"
        className="mt-5 w-full justify-center"
        disabled={!canRender || isRendering}
        onClick={onRender}
      >
        {isRendering ? "Rendering final video..." : "Render final video"}
      </Button>
    </StudioPanel>
  );
}
