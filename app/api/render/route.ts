import { NextResponse } from "next/server";
import { z } from "zod";
import { composeFinalVideo } from "@/lib/video-compose";
import {
  avatarJobSchema,
  brandGuideSchema,
  demoIdeaSchema,
  productBriefSchema,
  scriptSchema,
} from "@/lib/schemas";

export const runtime = "nodejs";

const requestSchema = z.object({
  productBrief: productBriefSchema,
  brandGuide: brandGuideSchema,
  idea: demoIdeaSchema,
  script: scriptSchema,
  avatar: avatarJobSchema,
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const result = await composeFinalVideo(body);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to render the final video.",
      },
      { status: 400 },
    );
  }
}
