import { generateStructured } from "@/lib/ai";
import type { BrandGuide, DemoIdea, IntroScript, ProductBrief } from "@/lib/schemas";
import { scriptSchema } from "@/lib/schemas";

export async function generateIntroScript({
  productBrief,
  brandGuide,
  idea,
}: {
  productBrief: ProductBrief;
  brandGuide: BrandGuide;
  idea: DemoIdea;
}): Promise<IntroScript> {
  return generateStructured({
    schema: scriptSchema,
    system:
      "You write concise, technical avatar intro scripts for confident DevRel presenters.",
    prompt: JSON.stringify({
      productBrief,
      brandGuide,
      idea,
      instruction:
        "Write one presenter script under 70 words and under 30 seconds. Start with a clear hook, then explain what the product/system does in concrete technical terms: workflow, integration, API, automation, data, deployment, collaboration, or operational surface as relevant from the product brief. End by teeing up the uploaded screen recording. Keep it natural and specific. Do not mention creating or generating an avatar.",
    }),
    fallback: () => ({
      titleCard: idea.title,
      presenterScript: `In the next minute, I’ll show how ${productBrief.productName} turns ${productBrief.primaryUseCase.toLowerCase()} into a repeatable workflow. We’ll look at the core system surface, the handoff it improves, and the proof point that matters technically, then jump into the screen recording to see it working end to end.`,
      lowerThird: `${productBrief.productName} product demo`,
      captions: [
        idea.title,
        productBrief.primaryUseCase,
        "Watch the workflow in action",
      ],
      durationSeconds: 26,
    }),
  });
}
