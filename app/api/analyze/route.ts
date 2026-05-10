import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeCompanyUrl } from "@/lib/url-analysis";

export const runtime = "nodejs";

const requestSchema = z.object({
  url: z.string().min(3),
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const result = await analyzeCompanyUrl(body.url);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to analyze the submitted URL.",
      },
      { status: 400 },
    );
  }
}
