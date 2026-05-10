import { NextResponse } from "next/server";
import { z } from "zod";
import { generateIntroScript } from "@/lib/script-generation";
import { brandGuideSchema, demoIdeaSchema, productBriefSchema } from "@/lib/schemas";

export const runtime = "nodejs";

const requestSchema = z.object({
  productBrief: productBriefSchema,
  brandGuide: brandGuideSchema,
  idea: demoIdeaSchema,
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const script = await generateIntroScript(body);

    return NextResponse.json({ script });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to draft the avatar intro script.",
      },
      { status: 400 },
    );
  }
}
