import { NextResponse } from "next/server";
import { z } from "zod";
import { generateDemoIdeas } from "@/lib/idea-generation";
import { brandGuideSchema, productBriefSchema } from "@/lib/schemas";

export const runtime = "nodejs";

const requestSchema = z.object({
  productBrief: productBriefSchema,
  brandGuide: brandGuideSchema,
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const ideas = await generateDemoIdeas(body.productBrief, body.brandGuide);

    return NextResponse.json({ ideas });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to generate demo ideas.",
      },
      { status: 400 },
    );
  }
}
