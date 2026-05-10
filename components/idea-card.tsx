"use client";

import { useState } from "react";
import type { DemoIdea } from "@/lib/schemas";
import { Button } from "@/components/ui-primitives";

export function IdeaCard({
  idea,
  isSelected,
  onSelect,
}: {
  idea: DemoIdea;
  isSelected: boolean;
  onSelect: (idea: DemoIdea) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <article
      className={`rounded-[1.5rem] border p-4 transition ${
        isSelected
          ? "border-[var(--foreground)] bg-white shadow-[0_18px_45px_rgba(21,19,15,0.13)]"
          : "border-[var(--line)] bg-white/45 hover:-translate-y-1 hover:bg-white/70"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--accent)]">
            {idea.targetAudience}
          </p>
          <h3 className="mt-2 font-display text-xl font-semibold leading-[1.05]">
            {idea.title}
          </h3>
        </div>
        <Button
          type="button"
          variant={isSelected ? "primary" : "secondary"}
          onClick={() => onSelect(idea)}
          className="shrink-0 px-4 py-2"
        >
          {isSelected ? "Selected" : "Select"}
        </Button>
      </div>

      <p className="mt-3 text-sm leading-5 text-[var(--muted)]">{idea.angle}</p>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
          {(idea.whatToDo ?? idea.suggestedDemoBeats).length} demo beats
        </p>
        <button
          type="button"
          className="rounded-full border border-[var(--line)] bg-white/70 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--foreground)] transition hover:border-[var(--foreground)]"
          onClick={() => setIsExpanded((expanded) => !expanded)}
        >
          {isExpanded ? "See less" : "See more"}
        </button>
      </div>

      {isExpanded ? (
        <div className="mt-5 border-t border-[var(--line)] pt-5">
          {idea.money ? (
            <div className="rounded-2xl bg-[#15130f] p-4 text-white">
              <p className="text-sm font-bold">Money</p>
              <p className="mt-2 text-sm leading-6 text-white/72">{idea.money}</p>
            </div>
          ) : null}
          <ExecutionList title="Video Run Of Show" items={idea.videoOutline} />
          {idea.technicalSetup ? (
            <div className="mt-5 rounded-2xl border border-[var(--line)] bg-white/60 p-4">
              <p className="text-sm font-bold">Technical setup</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                {idea.technicalSetup}
              </p>
            </div>
          ) : null}
          <SpecificAsset label="Sample App" value={idea.sampleApp} />
          <SpecificAsset label="Agent" value={idea.agent} />
          <SpecificAsset label="Exact Prompt" value={idea.prompt} />
          <ExecutionList title="Dataset To Paste" items={idea.dataset} />
          <SpecificAsset label="Integration" value={idea.integration} />
          <SpecificAsset label="Expected Output" value={idea.expectedOutput} />
          <ExecutionList title="To Do" items={idea.todo} />
          <ExecutionList title="What Worked" items={idea.whatWorked} />
          <ExecutionList title="What Bug" items={idea.whatBug} />
          <ExecutionList
            title="What To Do On Screen"
            items={idea.whatToDo ?? idea.suggestedDemoBeats}
          />
          <div className="mt-5 rounded-2xl bg-[#15130f]/[0.04] p-4">
            <p className="text-sm font-bold">Why it works</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              {idea.whyItWorks}
            </p>
          </div>
          {idea.sourceUrls.length > 0 ? (
            <p className="mt-4 text-xs font-semibold leading-5 text-[var(--muted)]">
              Sources:{" "}
              {idea.sourceUrls
                .slice(0, 2)
                .map((url) => new URL(url).hostname.replace(/^www\./, ""))
                .join(", ")}
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function SpecificAsset({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  if (!value) return null;

  return (
    <div className="mt-5 rounded-2xl border border-[var(--line)] bg-white/60 p-4">
      <p className="text-sm font-bold">{label}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{value}</p>
    </div>
  );
}

function ExecutionList({
  title,
  items,
}: {
  title: string;
  items?: string[];
}) {
  if (!items?.length) return null;

  return (
    <div className="mt-5">
      <p className="text-sm font-bold">{title}</p>
      <ol className="mt-3 space-y-2 text-sm leading-6 text-[var(--muted)]">
        {items.map((item, index) => (
          <li key={`${title}-${index}-${item}`} className="flex gap-3">
            <span className="font-bold text-[var(--foreground)]">{index + 1}.</span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
