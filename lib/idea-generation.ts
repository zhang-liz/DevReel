import { z } from "zod";
import { generateStructured } from "@/lib/ai";
import type { BrandGuide, DemoIdea, ProductBrief } from "@/lib/schemas";
import { demoIdeaSchema } from "@/lib/schemas";

const ideasSchema = z.object({
  ideas: z.array(demoIdeaSchema).length(3),
});

export async function generateDemoIdeas(
  productBrief: ProductBrief,
  brandGuide: BrandGuide,
): Promise<DemoIdea[]> {
  const fallbackIdeas = createFallbackIdeas(productBrief);

  const result = await generateStructured({
    schema: ideasSchema,
    system:
      "You are a senior DevRel engineer writing executable one-minute demo briefs for a junior technical teammate.",
    prompt: JSON.stringify({
      productBrief,
      brandGuide,
      videoPatternReference: {
        structure:
          "Intro: name product and category. Demo: navigate homepage/app, inspect traces/runs/items, filter by a label, compare two groups, aggregate into sessions/datasets, run evals/experiments/playground, show monitoring/customization. Outro: summarize why the workflow helps the user.",
        creativeInstruction:
          "Follow this same guided product-tour rhythm, but do not copy the Arize wording. Make it specific to the researched company and the concrete sample app/agent/dataset.",
      },
      instruction:
        "Generate exactly three product demo video ideas for a DevRel presenter using a real screen recording. Each idea must be specific enough for a junior technical person to execute without guessing. Required specificity: sampleApp must name the exact sample app and what it does; agent must name the exact agent if relevant; prompt must include the exact prompt text if relevant; dataset must list 2-5 concrete rows/items to paste or upload; integration must name the API/SDK/dashboard/integration to connect; expectedOutput must describe the exact success screen or output; videoOutline must be a timed run-of-show following the reference pattern: intro, homepage/app navigation, inspect records/traces/runs/items, filter/segment, compare/aggregate, collect into dataset or saved view, run eval/experiment/playground/monitoring equivalent, outro. Fill money, todo, whatWorked, whatBug, and whatToDo with concrete instructions. Forbidden vague phrases: 'prepare a sample app', 'prepare an agent', 'prepare a prompt', 'prepare a dataset', 'connect an integration', 'one realistic task', 'some data', 'a workflow'. If you mention an app, agent, prompt, dataset, bug, dashboard, or API call, name exactly what it is. Base everything on productBrief.researchBrief, proofPoints, and sourceUrls.",
    }),
    fallback: () => ({ ideas: fallbackIdeas }),
  });

  return result.ideas;
}

function createFallbackIdeas(productBrief: ProductBrief): DemoIdea[] {
  const product = productBrief.productName || productBrief.companyName;
  const sourceUrls = productBrief.sourceUrls.slice(0, 3);

  return [
    {
      id: "idea-workflow-win",
      title: `Instrument one workflow and inspect it in ${product}`,
      angle:
        `Show a technical viewer exactly how to go from a sample app or agent to a visible result in ${product}.`,
      targetAudience: productBrief.audience,
      valueProposition: productBrief.primaryUseCase,
      technicalSetup:
        productBrief.researchBrief ??
        `Use a prepared ${product} account or docs flow with one realistic sample project.`,
      sampleApp:
        `A Next.js support triage app for ${productBrief.companyName} that accepts customer tickets and calls one API route to classify urgency and route the ticket.`,
      agent:
        "Support-routing agent that reads a ticket, labels urgency, selects the owning team, and writes a short recommended reply.",
      prompt:
        "Classify this customer ticket by urgency, affected product area, likely owner, and recommended next action. Return JSON with urgency, owner, reason, and reply.",
      dataset: [
        "Ticket 1: Enterprise user cannot deploy after adding a new environment variable; build fails only in production.",
        "Ticket 2: Developer sees slow API responses after enabling tracing in a staging app.",
        "Ticket 3: PM asks whether the new integration supports SOC2-sensitive customer data.",
      ],
      integration:
        `Connect the sample app to ${product} using the product docs, SDK/API key, or dashboard project shown in the researched source pages.`,
      expectedOutput:
        `A visible ${product} run, trace, evaluation, dashboard event, or workflow result tied to the three support tickets.`,
      videoOutline: [
        `0:00 Intro - "${product} helps teams turn messy support signals into traceable product decisions."`,
        "0:08 Demo - open the Next.js support triage app and show the three ticket rows.",
        `0:16 Navigate - open the ${product} workspace where the triage runs are captured.`,
        "0:24 Inspect - click Ticket 1, show urgency, owner, reason, and reply JSON.",
        "0:34 Filter - filter to production-deploy tickets and compare Ticket 1 vs Ticket 2 urgency.",
        "0:44 Collect - save the two interesting tickets into a review dataset or saved view.",
        "0:52 Outro - show the final dashboard/result and explain what the junior teammate should record.",
      ],
      money:
        "Shows the fastest path from setup effort to a visible technical result, which lowers evaluation friction and shortens sales or adoption cycles.",
      todo: [
        `Create or open a ${product} workspace`,
        `Create the Next.js support triage sample app for ${productBrief.companyName}`,
        "Add the three support ticket rows listed in this card as demo data",
        "Paste the exact support-routing prompt from this card into the app or API route",
        `Connect the app to ${product} using the researched docs/dashboard path`,
      ],
      whatWorked: [
        `A viewer can see the workflow land inside ${product}`,
        "The final dashboard/result screen clearly proves the setup succeeded",
      ],
      whatBug: [
        "The demo should reveal where setup, instrumentation, or data flow usually breaks",
      ],
      whatToDo: [
        `Open the ${product} workspace and the Next.js support triage app side by side`,
        "Show the three ticket rows and the exact prompt being used",
        "Submit Ticket 1 through the app and show the API/dashboard event created",
        `Open ${product} and inspect the run, trace, eval, or workflow result for Ticket 1`,
        "Repeat quickly for Ticket 2 and show the difference in urgency or owner",
      ],
      whyItWorks:
        "A concrete setup-to-result walkthrough gives DevRel viewers a demo they can copy immediately.",
      suggestedDemoBeats: [
        `Open the relevant ${product} quickstart, docs page, or product dashboard`,
        "Show the minimal setup: project, API key, SDK/package, or integration setting",
        "Run one realistic request, trace, prompt, evaluation, or dataset job",
        `Inspect the result inside ${product} and explain the signal a developer should trust`,
      ],
      sourceUrls,
    },
    {
      id: "idea-integration-path",
      title: `Debug one concrete issue with ${product}`,
      angle:
        "Turn the demo into a practical investigation: start from a broken or low-quality output, then use the product to find the cause.",
      targetAudience: "developers and DevRel teams",
      valueProposition:
        productBrief.primaryUseCase,
      technicalSetup:
        "Prepare a small app, agent trace, prompt run, or dataset with one known latency, error, hallucination, or quality issue.",
      sampleApp:
        `A checkout assistant demo for ${productBrief.companyName} that answers pricing, deployment, and security questions from a small knowledge base.`,
      agent:
        "Checkout assistant agent that retrieves one answer, calls one tool, and explains the recommendation to a developer buyer.",
      prompt:
        "Answer the buyer question using only the provided product notes. If the answer is missing, say what source is needed. Include confidence and cited source id.",
      dataset: [
        "Source A: Deployment requires project-level environment variables before production build.",
        "Source B: Enterprise security review requires SOC2, SSO, and audit log documentation.",
        "Source C: Pricing question: overage billing starts when monthly included usage is exceeded.",
      ],
      integration:
        `Send the assistant run, trace, prompt, dataset row, or evaluation result into ${product} so the debugging view has something concrete to inspect.`,
      expectedOutput:
        "A visible failed or low-confidence assistant answer that can be traced back to the missing or wrong source row.",
      videoOutline: [
        `0:00 Intro - "${product} helps find why an assistant answer failed, not just that it failed."`,
        "0:08 Demo - open the checkout assistant and ask the enterprise security question.",
        "0:16 Inspect - show the vague answer with low confidence or missing citation.",
        `0:24 Navigate - open ${product} to the captured run, trace, prompt, or eval record.`,
        "0:34 Segment - filter to security-review questions and compare the failed run to a passing pricing run.",
        "0:44 Fix - restore Source B and rerun the same prompt.",
        "0:54 Outro - show the corrected answer with cited source id and explain the debugging loop.",
      ],
      money:
        "Debugging demos prove the product saves engineering time by reducing investigation loops.",
      todo: [
        "Build the checkout assistant with the three source rows listed in this card",
        "Delete or corrupt Source B before the first run so the security answer fails",
        `Send the run data into ${product}`,
        "Write down the expected root cause: missing security source row",
      ],
      whatWorked: [
        "The viewer sees the problem, the drill-down, and the root cause in one flow",
        "The final screen makes the next engineering action obvious",
      ],
      whatBug: [
        "The checkout assistant gives a vague or hallucinated security answer because Source B is missing or corrupted",
      ],
      whatToDo: [
        "Ask the checkout assistant: 'Can we pass enterprise security review with SSO and audit logs?'",
        "Show the vague or low-confidence answer",
        `Open ${product} and find the related run, trace, prompt, dataset row, or metric`,
        "Drill into the missing/corrupted Source B evidence",
        "Restore Source B and rerun the question to show the fixed answer",
      ],
      whyItWorks:
        "A debugging story is specific enough for technical viewers and makes the dashboard value obvious without a long setup.",
      suggestedDemoBeats: [
        "Start with the failing output or suspicious production signal",
        `Open the related trace, experiment, or dashboard view in ${product}`,
        "Filter or drill into the exact span, prompt, model, dataset row, or metric",
        "Show the root cause and the next action a developer would take",
      ],
      sourceUrls,
    },
    {
      id: "idea-release-proof",
      title: `Prove one recent ${product} capability`,
      angle:
        "Use one current product claim as the narrative spine and prove it through a focused screen recording.",
      targetAudience: "technical evaluators and developer advocates",
      valueProposition:
        productBrief.proofPoints[0] ?? "Show measurable value quickly and credibly.",
      technicalSetup:
        "Use a recent release page, docs page, or product screen as the anchor, then show one task that proves the claim.",
      sampleApp:
        `A release-readiness checklist app for ${productBrief.companyName} that validates whether a product launch page has docs, proof, and a working CTA.`,
      agent:
        "Launch QA agent that checks a release claim against docs, changelog notes, and a live product screen.",
      prompt:
        "Review this launch claim and mark it ready only if docs, proof point, and CTA are all present. Return missing_items and ready_to_publish.",
      dataset: [
        "Launch claim: New workflow reduces setup time for technical teams.",
        "Docs proof: Quickstart page includes setup command and API key step.",
        "CTA proof: Dashboard shows the completed workflow result.",
      ],
      integration:
        `Use ${product} to capture the launch QA run, checklist result, dashboard proof, or evaluation output.`,
      expectedOutput:
        "A release QA result that changes from not ready to ready after the missing proof item is added.",
      videoOutline: [
        `0:00 Intro - "${product} turns launch claims into proof a technical buyer can inspect."`,
        "0:08 Demo - open the release-readiness checklist app with the launch claim row visible.",
        "0:16 Inspect - run Launch QA and show ready_to_publish=false.",
        `0:24 Navigate - open ${product} and inspect the saved run or checklist result.`,
        "0:34 Compare - show the missing CTA proof beside the docs proof and launch claim.",
        "0:44 Experiment - add the CTA proof row and rerun the checklist.",
        "0:54 Outro - show ready_to_publish=true and summarize the launch-proof workflow.",
      ],
      money:
        "A release-proof demo turns a product announcement into proof that a buyer or developer can trust.",
      todo: [
        "Create the release-readiness checklist app",
        "Paste the three launch dataset rows from this card",
        "Remove the CTA proof row for the first run",
        `Connect the checklist run to ${product}`,
      ],
      whatWorked: [
        "The before-and-after result is visible on screen",
        "The demo proves one claim instead of touring the whole product",
      ],
      whatBug: [
        "The release claim is not publish-ready because the CTA proof row is missing",
      ],
      whatToDo: [
        "Open the release-readiness checklist app with the launch claim row visible",
        "Run the Launch QA agent and show ready_to_publish=false",
        `Open ${product} and inspect the captured run or checklist result`,
        "Add the missing CTA proof row",
        "Rerun and show ready_to_publish=true with the completed proof",
      ],
      whyItWorks:
        "A single recent capability keeps the demo tight and gives the final CTA a clear reason to exist.",
      suggestedDemoBeats: [
        "State the release note, docs claim, or product capability being tested",
        `Open the exact ${product} product surface where that capability lives`,
        "Complete one realistic task that uses it",
        "End with the before-and-after result",
      ],
      sourceUrls,
    },
  ];
}
