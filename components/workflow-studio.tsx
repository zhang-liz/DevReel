"use client";

import { useMemo, useState } from "react";
import { BrandGuidePanel } from "@/components/brand-guide-panel";
import { IdeaCard } from "@/components/idea-card";
import { RenderTimeline } from "@/components/render-timeline";
import { Button, SectionLabel, StudioPanel } from "@/components/ui-primitives";
import { UrlForm } from "@/components/url-form";
import { VideoPreview } from "@/components/video-preview";
import type {
  AnalysisResult,
  AvatarJob,
  DemoIdea,
  IntroScript,
  RenderResult,
} from "@/lib/schemas";

type BusyState =
  | "idle"
  | "analyzing"
  | "script"
  | "avatar"
  | "avatar-polling"
  | "rendering";

export function WorkflowStudio() {
  const [url, setUrl] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult>();
  const [selectedIdea, setSelectedIdea] = useState<DemoIdea>();
  const [script, setScript] = useState<IntroScript>();
  const [avatar, setAvatar] = useState<AvatarJob>();
  const [render, setRender] = useState<RenderResult>();
  const [busy, setBusy] = useState<BusyState>("idle");
  const [error, setError] = useState<string>();

  const activeStep = useMemo(() => {
    if (render?.videoUrl) return 5;
    if (avatar?.videoUrl) return 4;
    if (script) return 2;
    if (selectedIdea) return 1;
    if (analysis) return 1;
    return 0;
  }, [analysis, avatar?.videoUrl, render?.videoUrl, script, selectedIdea]);

  async function callJson<T>(path: string, init: RequestInit): Promise<T> {
    const response = await fetch(path, init);
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error ?? "Request failed");
    }

    return payload as T;
  }

  async function analyzeUrl() {
    setBusy("analyzing");
    setError(undefined);
    setRender(undefined);
    setAvatar(undefined);
    setScript(undefined);
    setSelectedIdea(undefined);

    try {
      const result = await callJson<AnalysisResult>("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      setAnalysis(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not analyze URL");
    } finally {
      setBusy("idle");
    }
  }

  async function draftIntroScript() {
    if (!analysis || !selectedIdea) return;

    setBusy("script");
    setError(undefined);
    setAvatar(undefined);

    try {
      const result = await callJson<{ script: IntroScript }>(
        "/api/script",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productBrief: analysis.productBrief,
            brandGuide: analysis.brandGuide,
            idea: selectedIdea,
          }),
        },
      );

      setScript(result.script);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not draft avatar intro script",
      );
    } finally {
      setBusy("idle");
    }
  }

  async function recordAvatarIntro() {
    if (!script) return;

    setBusy("avatar");
    setError(undefined);

    try {
      const result = await callJson<{ avatar: AvatarJob }>(
        "/api/avatar",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ script }),
        },
      );

      setAvatar(result.avatar);
      if (
        result.avatar.id &&
        result.avatar.status !== "completed" &&
        result.avatar.status !== "mocked"
      ) {
        await pollAvatarStatus(result.avatar.id);
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not record avatar intro",
      );
    } finally {
      setBusy("idle");
    }
  }

  async function pollAvatarStatus(avatarId: string) {
    setBusy("avatar-polling");

    for (let attempt = 0; attempt < 60; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const result = await callJson<{ avatar: AvatarJob }>(
        `/api/avatar?id=${encodeURIComponent(avatarId)}`,
        { method: "GET" },
      );
      setAvatar(result.avatar);

      if (result.avatar.status === "completed" || result.avatar.status === "mocked") {
        return;
      }

      if (result.avatar.status === "failed") {
        throw new Error(result.avatar.error ?? "HeyGen avatar generation failed.");
      }
    }

    throw new Error(
      "HeyGen is still processing after 3 minutes. The app is polling correctly, but HeyGen has not returned a video URL yet. Keep the video id and try polling again.",
    );
  }

  async function refreshAvatarStatus() {
    if (!avatar?.id) return;

    setBusy("avatar-polling");
    setError(undefined);

    try {
      const result = await callJson<{ avatar: AvatarJob }>(
        `/api/avatar?id=${encodeURIComponent(avatar.id)}`,
        { method: "GET" },
      );
      setAvatar(result.avatar);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not refresh avatar status",
      );
    } finally {
      setBusy("idle");
    }
  }

  async function renderVideo() {
    if (!analysis || !selectedIdea || !script || !avatar?.videoUrl) return;

    setBusy("rendering");
    setError(undefined);

    try {
      const result = await callJson<RenderResult>("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productBrief: analysis.productBrief,
          brandGuide: analysis.brandGuide,
          idea: selectedIdea,
          script,
          avatar,
        }),
      });
      setRender(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not render video");
    } finally {
      setBusy("idle");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-8 md:px-8 lg:px-10">
      <header className="reveal grid gap-8 py-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
        <div>
          <p className="text-sm font-extrabold uppercase tracking-[0.34em] text-[var(--accent)]">
            DevReel
          </p>
          <h1 className="font-display mt-5 max-w-4xl text-6xl font-semibold leading-[0.92] tracking-[-0.04em] md:text-8xl">
            A product demo producer for teams with a story to ship.
          </h1>
        </div>
        <p className="max-w-xl text-base leading-8 text-[var(--muted)]">
          Paste a company URL, pick the sharpest demo angle, generate an avatar
          intro, and package it into an Arize-style motion graphics video.
        </p>
      </header>

      <section className="reveal studio-card grain rounded-[2.25rem] p-4 md:p-6">
        <UrlForm
          url={url}
          isLoading={busy === "analyzing"}
          onUrlChange={setUrl}
          onSubmit={analyzeUrl}
        />
        {error ? (
          <p className="mt-4 rounded-2xl border border-red-900/20 bg-red-50/70 p-4 text-sm font-semibold text-red-900">
            {error}
          </p>
        ) : null}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.4fr_0.8fr]">
        <div className="space-y-6">
          <BrandGuidePanel
            brandGuide={analysis?.brandGuide}
            productBrief={analysis?.productBrief}
          />
          <RenderTimeline activeStep={activeStep} />
        </div>

        <StudioPanel>
          <SectionLabel>Demo Concepts</SectionLabel>
          {analysis ? (
            <div className="space-y-4">
              {analysis.ideas.map((idea) => (
                <IdeaCard
                  key={idea.id}
                  idea={idea}
                  isSelected={selectedIdea?.id === idea.id}
                  onSelect={(idea) => {
                    setSelectedIdea(idea);
                    setScript(undefined);
                    setAvatar(undefined);
                    setRender(undefined);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-[34rem] items-center justify-center rounded-[1.5rem] border border-dashed border-[var(--line)] p-8 text-center text-sm leading-6 text-[var(--muted)]">
              Three concise DevRel/product marketing video ideas will appear
              here after analysis.
            </div>
          )}
        </StudioPanel>

        <div className="space-y-6">
          <StudioPanel>
            <SectionLabel>Avatar Intro</SectionLabel>
            <p className="text-sm leading-6 text-[var(--muted)]">
              Draft the 30-second intro first, edit it, then send the final
              version to the configured HeyGen avatar.
            </p>
            <Button
              type="button"
              className="mt-5 w-full"
              disabled={!selectedIdea || busy === "script"}
              onClick={draftIntroScript}
            >
              {busy === "script" ? "Drafting script..." : "Draft editable script"}
            </Button>
            {script ? (
              <div className="mt-5 space-y-3 rounded-2xl bg-white/45 p-4">
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
                    Presenter Script
                  </span>
                  <textarea
                    className="mt-3 min-h-40 w-full resize-y rounded-2xl border border-[var(--line)] bg-white/80 p-3 text-sm leading-6 outline-none focus:border-[var(--foreground)]"
                    value={script.presenterScript}
                    onChange={(event) => {
                      setScript({
                        ...script,
                        presenterScript: event.target.value,
                      });
                      setAvatar(undefined);
                      setRender(undefined);
                    }}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
                    Title Card
                  </span>
                  <input
                    className="mt-3 w-full rounded-2xl border border-[var(--line)] bg-white/80 p-3 text-sm outline-none focus:border-[var(--foreground)]"
                    value={script.titleCard}
                    onChange={(event) => {
                      setScript({ ...script, titleCard: event.target.value });
                      setRender(undefined);
                    }}
                  />
                </label>
                <Button
                  type="button"
                  className="w-full"
                  disabled={busy === "avatar" || busy === "avatar-polling"}
                  onClick={recordAvatarIntro}
                >
                  {busy === "avatar"
                    ? "Starting avatar job..."
                    : busy === "avatar-polling"
                      ? "Waiting for HeyGen..."
                      : "Send edited script to HeyGen"}
                </Button>
              </div>
            ) : null}
            {avatar ? (
              <div className="mt-4 rounded-2xl bg-[#15130f]/[0.04] p-3">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--moss)]">
                  Avatar status: {avatar.status}
                </p>
                <p className="mt-2 break-all text-xs font-semibold text-[var(--muted)]">
                  Video id: {avatar.id}
                </p>
                {avatar.lastCheckedAt ? (
                  <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                    Last checked:{" "}
                    {new Date(avatar.lastCheckedAt).toLocaleTimeString()}
                  </p>
                ) : null}
                {avatar.error ? (
                  <p className="mt-2 text-xs font-semibold text-red-900">
                    {avatar.error}
                  </p>
                ) : null}
                {avatar.videoUrl ? (
                  <div className="mt-3 space-y-3">
                    <video
                      className="aspect-video w-full rounded-xl bg-black object-contain"
                      src={avatar.videoUrl}
                      controls
                    />
                    <a
                      className="inline-block text-xs font-bold text-[var(--accent)]"
                      href={avatar.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open avatar video
                    </a>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    <p className="text-xs leading-5 text-[var(--muted)]">
                      HeyGen is still rendering. You can refresh this status
                      without generating a new avatar job.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      disabled={busy === "avatar-polling"}
                      onClick={refreshAvatarStatus}
                    >
                      {busy === "avatar-polling"
                        ? "Refreshing avatar..."
                        : "Refresh avatar status"}
                    </Button>
                  </div>
                )}
              </div>
            ) : null}
          </StudioPanel>

          <VideoPreview
            script={script}
            render={render}
            canRender={Boolean(analysis && selectedIdea && script && avatar?.videoUrl)}
            isRendering={busy === "rendering"}
            onRender={renderVideo}
          />
        </div>
      </section>
    </main>
  );
}
