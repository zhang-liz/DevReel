import { NextResponse } from "next/server";
import { z } from "zod";
import { generateAvatarVideo, getAvatarVideoStatus } from "@/lib/heygen";
import { scriptSchema } from "@/lib/schemas";

export const runtime = "nodejs";

const requestSchema = z.object({
  script: scriptSchema,
});

const statusSchema = z.object({
  id: z.string().min(1),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const { id } = statusSchema.parse({ id: searchParams.get("id") });
    const avatar = await getAvatarVideoStatus(id);

    return NextResponse.json({ avatar });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to poll avatar status.",
      },
      { status: 400 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const avatar = await generateAvatarVideo(body.script);

    return NextResponse.json({ avatar });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to record avatar intro.",
      },
      { status: 400 },
    );
  }
}
