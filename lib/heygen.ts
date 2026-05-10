import { mkdir } from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { cleanEnvSecret } from "@/lib/env";
import type { AvatarJob, IntroScript } from "@/lib/schemas";
import { renderDir } from "@/lib/paths";

type HeyGenCreateResponse = {
  data?: {
    video_id?: string;
  };
  error?: string;
  message?: string;
};

type HeyGenStatusResponse = {
  data?: {
    status?: "waiting" | "pending" | "processing" | "completed" | "failed";
    video_url?: string;
    error?: string | { message?: string; detail?: string; code?: number };
  };
  message?: string;
};

export async function generateAvatarVideo(script: IntroScript): Promise<AvatarJob> {
  const apiKey = cleanEnvSecret(process.env.HEYGEN_API_KEY);

  if (!apiKey) {
    return createMockAvatarVideo(script);
  }

  const avatarId = getConfiguredAvatarId();
  const voiceId = cleanEnvSecret(process.env.HEYGEN_VOICE_ID);

  if (!avatarId) {
    throw new Error(
      "HEYGEN_AVATAR_ID is required. Add the avatar id from HeyGen to .env.local, then restart the dev server.",
    );
  }

  if (!voiceId) {
    throw new Error(
      "HEYGEN_VOICE_ID is required. Add the voice id from HeyGen to .env.local, then restart the dev server.",
    );
  }

  return createHeyGenVideo(script, apiKey, avatarId, voiceId);
}

export async function getAvatarVideoStatus(videoId: string): Promise<AvatarJob> {
  const apiKey = cleanEnvSecret(process.env.HEYGEN_API_KEY);

  if (!apiKey) {
    throw new Error("HEYGEN_API_KEY is required to poll a HeyGen video.");
  }

  return pollHeyGenVideo(videoId, apiKey);
}

async function createHeyGenVideo(
  script: IntroScript,
  apiKey: string,
  avatarId: string,
  voiceId: string,
): Promise<AvatarJob> {
  const createResponse = await fetch("https://api.heygen.com/v2/video/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
    body: JSON.stringify({
      video_inputs: [
        {
          character: {
            type: "avatar",
            avatar_id: avatarId,
            avatar_style: "normal",
          },
          voice: {
            type: "text",
            input_text: script.presenterScript,
            voice_id: voiceId,
          },
          background: {
            type: "color",
            value: "#f7f2e8",
          },
        },
      ],
      dimension: {
        width: 1280,
        height: 720,
      },
    }),
  });

  const createPayload = (await createResponse.json()) as HeyGenCreateResponse;
  const videoId = createPayload.data?.video_id;

  if (!createResponse.ok || !videoId) {
    throw new Error(
      createPayload.error ??
        createPayload.message ??
        "HeyGen could not create the avatar video.",
    );
  }

  return {
    id: videoId,
    status: "queued",
  };
}

function getConfiguredAvatarId(): string | undefined {
  return (
    cleanEnvSecret(process.env.HEYGEN_AVATAR_ID) ||
    cleanEnvSecret(process.env.HEYGEN_AVATAR_IDS)
      ?.split(",")
      .map((avatarId) => cleanEnvSecret(avatarId))
      .find(Boolean)
  );
}

async function pollHeyGenVideo(videoId: string, apiKey: string): Promise<AvatarJob> {
  const response = await fetch(
    `https://api.heygen.com/v1/video_status.get?video_id=${videoId}`,
    {
      headers: {
        "X-Api-Key": apiKey,
      },
    },
  );
  const payload = (await response.json()) as HeyGenStatusResponse;
  const status = payload.data?.status;

  if (status === "completed" && payload.data?.video_url) {
    return {
      id: videoId,
      status: "completed",
      videoUrl: payload.data.video_url,
      lastCheckedAt: new Date().toISOString(),
    };
  }

  if (status === "failed") {
    return {
      id: videoId,
      status: "failed",
      error: formatHeyGenError(payload.data?.error) ?? "HeyGen video generation failed.",
      lastCheckedAt: new Date().toISOString(),
    };
  }

  return {
    id: videoId,
    status: status === "waiting" || status === "pending" ? "queued" : "processing",
    error: payload.message && payload.message !== "Success" ? payload.message : undefined,
    lastCheckedAt: new Date().toISOString(),
  };
}

function formatHeyGenError(
  error: string | { message?: string; detail?: string; code?: number } | undefined,
): string | undefined {
  if (!error) return undefined;
  if (typeof error === "string") return error;

  return error.detail ?? error.message ?? `HeyGen error ${error.code}`;
}

async function createMockAvatarVideo(script: IntroScript): Promise<AvatarJob> {
  const id = crypto.randomUUID();
  const directory = renderDir();
  const outputPath = path.join(directory, `${id}-avatar.mp4`);
  await mkdir(directory, { recursive: true });
  await new Promise<void>((resolve, reject) => {
    execFile(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=0x15130f:s=1280x720:r=30",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=channel_layout=stereo:sample_rate=44100",
        "-t",
        String(script.durationSeconds),
        "-vf",
        mockAvatarFilter(script),
        "-shortest",
        "-pix_fmt",
        "yuv420p",
        outputPath,
      ],
      (error) => {
        if (error) reject(error);
        else resolve();
      },
    );
  });

  return {
    id,
    status: "mocked",
    videoUrl: `/renders/${path.basename(outputPath)}`,
    localPath: outputPath,
  };
}

function mockAvatarFilter(script: IntroScript) {
  void script;

  return [
    "drawbox=x=190:y=150:w=260:h=260:color=0xc96e37:t=fill",
    "drawbox=x=470:y=210:w=610:h=24:color=0xf7f2e8:t=fill",
    "drawbox=x=470:y=265:w=470:h=18:color=0xf7f2e8@0.72:t=fill",
    "drawbox=x=96:y=560:w=820:h=28:color=0xf7f2e8:t=fill",
    "drawbox=x=96:y=610:w=540:h=16:color=0xf7f2e8@0.68:t=fill",
  ].join(",");
}
