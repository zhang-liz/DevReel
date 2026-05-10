import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  AvatarJob,
  BrandGuide,
  DemoIdea,
  IntroScript,
  ProductBrief,
  RenderResult,
} from "@/lib/schemas";
import { renderDir } from "@/lib/paths";
import { arizeMotionStyle } from "@/lib/motion-style";

const FINAL_VIDEO_DURATION_SECONDS = 15;

export async function composeFinalVideo({
  productBrief,
  brandGuide,
  idea,
  script,
  avatar,
}: {
  productBrief: ProductBrief;
  brandGuide: BrandGuide;
  idea: DemoIdea;
  script: IntroScript;
  avatar: AvatarJob;
}): Promise<RenderResult> {
  const id = crypto.randomUUID();
  const directory = renderDir();
  await mkdir(directory, { recursive: true });

  const avatarPath = await resolveAvatarPath(avatar, directory, id);
  const graphicsPath = path.join(directory, `${id}-motion.mp4`);
  const outputPath = path.join(directory, `${id}-final.mp4`);

  await createMotionGraphics({
    outputPath: graphicsPath,
    productBrief,
    brandGuide,
    idea,
    script,
  });

  await runFfmpeg([
    "-y",
    "-i",
    avatarPath,
    "-i",
    graphicsPath,
    "-filter_complex",
    avatarMotionFilter(),
    "-map",
    "[v]",
    "-map",
    "0:a?",
    "-c:v",
    "libx264",
    "-c:a",
    "aac",
    "-t",
    String(FINAL_VIDEO_DURATION_SECONDS),
    "-pix_fmt",
    "yuv420p",
    outputPath,
  ]);

  return {
    id,
    status: "completed",
    videoUrl: `/renders/${path.basename(outputPath)}`,
    filePath: outputPath,
  };
}

async function createMotionGraphics({
  outputPath,
  productBrief,
  brandGuide,
  idea,
  script,
}: {
  outputPath: string;
  productBrief: ProductBrief;
  brandGuide: BrandGuide;
  idea: DemoIdea;
  script: IntroScript;
}) {
  const background = arizeMotionStyle.colors.background;
  const cyan = arizeMotionStyle.colors.cyan;
  const violet = arizeMotionStyle.colors.violet;
  const lime = arizeMotionStyle.colors.lime;
  const white = arizeMotionStyle.colors.white;
  const brandAccent = brandGuide.colors.accent || lime;
  void productBrief;
  void idea;
  void script;

  await runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=${normalizeFfmpegColor(background)}:s=1280x720:r=30`,
    "-f",
    "lavfi",
    "-i",
    "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-t",
    String(FINAL_VIDEO_DURATION_SECONDS),
    "-vf",
    motionGraphicsFilter({ cyan, violet, lime, white, brandAccent }),
    "-shortest",
    "-pix_fmt",
    "yuv420p",
    outputPath,
  ]);
}

async function resolveAvatarPath(
  avatar: AvatarJob,
  directory: string,
  id: string,
): Promise<string> {
  if (avatar.localPath) {
    return avatar.localPath;
  }

  if (!avatar.videoUrl) {
    throw new Error("Avatar video is not ready yet.");
  }

  if (avatar.videoUrl.startsWith("/renders/")) {
    return path.join(directory, path.basename(avatar.videoUrl));
  }

  const response = await fetch(avatar.videoUrl);
  if (!response.ok) {
    throw new Error("Could not download the HeyGen avatar video.");
  }

  const outputPath = path.join(directory, `${id}-avatar-download.mp4`);
  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(outputPath, buffer);
  return outputPath;
}

function motionGraphicsFilter({
  cyan,
  violet,
  lime,
  white,
  brandAccent,
}: {
  cyan: string;
  violet: string;
  lime: string;
  white: string;
  brandAccent: string;
}) {
  const cyanColor = normalizeFfmpegColor(cyan);
  const violetColor = normalizeFfmpegColor(violet);
  const limeColor = normalizeFfmpegColor(lime);
  const whiteColor = normalizeFfmpegColor(white);
  const brandColor = normalizeFfmpegColor(brandAccent);

  return [
    `drawbox=x=70:y=54:w=1140:h=612:color=${whiteColor}@0.08:t=2`,
    `drawbox=x=100:y=92:w=420:h=38:color=${cyanColor}@0.9:t=fill:enable='between(t,2,10)'`,
    `drawbox=x=100:y=158:w=940:h=2:color=${cyanColor}@0.45:t=fill:enable='between(t,2,10)'`,
    `drawbox=x=100:y=216:w=760:h=44:color=${violetColor}@0.25:t=fill:enable='between(t,3,10)'`,
    `drawbox=x=100:y=296:w=620:h=44:color=${cyanColor}@0.18:t=fill:enable='between(t,4,10)'`,
    `drawbox=x=100:y=376:w=720:h=44:color=${limeColor}@0.18:t=fill:enable='between(t,5,10)'`,
    `drawbox=x=100:y=476:w=220:h=96:color=${brandColor}@0.42:t=fill:enable='between(t,6,10)'`,
    `drawbox=x=354:y=476:w=220:h=96:color=${cyanColor}@0.32:t=fill:enable='between(t,7,10)'`,
    `drawbox=x=608:y=476:w=220:h=96:color=${violetColor}@0.32:t=fill:enable='between(t,8,10)'`,
    `drawbox=x=862:y=476:w=220:h=96:color=${limeColor}@0.32:t=fill:enable='between(t,9,10)'`,
    `drawbox=x=110:y=594:w=980:h=10:color=${whiteColor}@0.18:t=fill:enable='between(t,6,10)'`,
    `drawbox=x=110:y=622:w=720:h=8:color=${cyanColor}@0.42:t=fill:enable='between(t,8,10)'`,
  ].join(",");
}

function avatarMotionFilter() {
  return [
    "[0:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x050816[avatarFull]",
    "[0:v]scale=302:170:force_original_aspect_ratio=decrease,pad=302:170:(ow-iw)/2:(oh-ih)/2:color=0x050816[avatarPip]",
    "[1:v]scale=1280:720[graphics]",
    "[graphics][avatarPip]overlay=x=930:y=486:enable='between(t,3,10)'[mid]",
    "[mid][avatarFull]overlay=x=0:y=0:enable='between(t,0,3)+between(t,10,15)'[v]",
  ].join(";");
}

function runFfmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    execFile("ffmpeg", args, (error, _stdout, stderr) => {
      if (error) {
        reject(new Error(stderr || error.message));
      } else {
        resolve();
      }
    });
  });
}

function normalizeFfmpegColor(color: string) {
  return color.startsWith("#") ? `0x${color.slice(1)}` : color;
}

