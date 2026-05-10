import { tavily } from "@tavily/core";
import { z } from "zod";
import { generateStructured } from "@/lib/ai";
import { cleanVisibleMessaging, inferBrandGuideFromText } from "@/lib/brand-guide";
import { cleanEnvSecret } from "@/lib/env";
import { generateDemoIdeas } from "@/lib/idea-generation";
import {
  extractSiteBrandAssets,
  mergeBrandAssetsIntoGuide,
} from "@/lib/site-brand-assets";
import type { AnalysisResult, ProductBrief } from "@/lib/schemas";
import { brandGuideSchema, productBriefSchema } from "@/lib/schemas";

const analysisDraftSchema = z.object({
  productBrief: productBriefSchema,
  brandGuide: brandGuideSchema.optional(),
});

type ExtractedPage = {
  url: string;
  title?: string;
  content: string;
};

export async function analyzeCompanyUrl(url: string): Promise<AnalysisResult> {
  const normalizedUrl = normalizeUrl(url);
  const [initialPages, brandAssets] = await Promise.all([
    extractPages(normalizedUrl),
    extractSiteBrandAssets(normalizedUrl),
  ]);
  const researchPages = await researchProductPages(normalizedUrl, initialPages);
  const pages = dedupePages([...initialPages, ...researchPages]).slice(0, 6);
  const pageText = pages
    .map((page) => `URL: ${page.url}\nTITLE: ${page.title ?? ""}\n${page.content}`)
    .join("\n\n---\n\n")
    .slice(0, 12000);
  const productEvidence = buildProductEvidence(pages);
  const fallbackBrandGuide = inferBrandGuideFromText(pageText, normalizedUrl);
  const fallbackProductBrief = createFallbackProductBrief(normalizedUrl, pages);

  const draft = await generateStructured({
    schema: analysisDraftSchema,
    system:
      "You analyze public company websites for concise product marketing and DevRel demo planning.",
    prompt: JSON.stringify({
      url: normalizedUrl,
      extractedPages: pageText,
      brandAssetEvidence: brandAssets.evidence,
      productEvidence,
      instruction:
        "Identify company name and the latest or most currently promoted product offering from visible website, product, changelog, blog, launch, docs, or integration signals. Ignore raw code/CSS/JS snippets, navigation lists, event banners, and download links as product messaging. Build a lightweight brand guide from real visual evidence: detected website colors, detected font families, and visible typography cues. Product summary must be human-readable marketing copy, not source code or extraction metadata. researchBrief must be a 3-5 sentence technical brief explaining what the product does, who uses it, and the clearest demoable workflow.",
    }),
    fallback: () => ({
      productBrief: fallbackProductBrief,
      brandGuide: fallbackBrandGuide,
    }),
  });

  const productBrief = sanitizeProductBrief(
    {
      ...draft.productBrief,
      sourceUrls: pages.map((page) => page.url),
    },
    fallbackProductBrief,
  );
  const brandGuide = mergeBrandAssetsIntoGuide(
    draft.brandGuide ?? fallbackBrandGuide,
    brandAssets,
  );
  const ideas = await generateDemoIdeas(productBrief, brandGuide);

  return {
    productBrief,
    brandGuide,
    ideas,
  };
}

function sanitizeProductBrief(
  productBrief: ProductBrief,
  fallback: ProductBrief,
): ProductBrief {
  return {
    ...productBrief,
    companyName: cleanVisibleMessaging(productBrief.companyName, fallback.companyName),
    productName: cleanVisibleMessaging(productBrief.productName, fallback.productName),
    productSummary: cleanVisibleMessaging(
      productBrief.productSummary,
      fallback.productSummary,
    ),
    audience: cleanVisibleMessaging(productBrief.audience, fallback.audience),
    primaryUseCase: cleanVisibleMessaging(
      productBrief.primaryUseCase,
      fallback.primaryUseCase,
    ),
    proofPoints: productBrief.proofPoints
      .map((point, index) =>
        cleanVisibleMessaging(point, fallback.proofPoints[index] ?? fallback.proofPoints[0]),
      )
      .filter(Boolean)
      .slice(0, 6),
    researchBrief: cleanVisibleMessaging(
      productBrief.researchBrief ?? fallback.productSummary,
      fallback.productSummary,
    ),
  };
}

function buildProductEvidence(pages: ExtractedPage[]): string {
  const rankedPages = pages
    .map((page) => ({
      page,
      score: scoreProductPage(page),
    }))
    .sort((left, right) => right.score - left.score)
    .slice(0, 4);

  return rankedPages
    .map(({ page }) => {
      const content = page.content.replace(/\s+/g, " ").slice(0, 1200);

      return `URL: ${page.url}\nTITLE: ${page.title ?? ""}\nEXCERPT: ${content}`;
    })
    .join("\n\n");
}

function scoreProductPage(page: ExtractedPage): number {
  const haystack = `${page.url} ${page.title ?? ""} ${page.content}`.toLowerCase();
  const weightedSignals: Array<[RegExp, number]> = [
    [/\/(product|platform|solutions|features|docs|developers)\b/, 6],
    [/\/(blog|changelog|release|launch|news|updates)\b/, 5],
    [/\b(new|latest|launch|released|announcing|introducing|now available)\b/, 4],
    [/\b(api|sdk|workflow|automation|developer|integration|dashboard)\b/, 3],
  ];

  return weightedSignals.reduce(
    (score, [pattern, weight]) => score + (pattern.test(haystack) ? weight : 0),
    0,
  );
}

function normalizeUrl(input: string): string {
  const withProtocol = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  return new URL(withProtocol).toString();
}

async function extractPages(url: string): Promise<ExtractedPage[]> {
  const apiKey = cleanEnvSecret(process.env.TAVILY_API_KEY);

  if (!apiKey) {
    return [
      {
        url,
        title: new URL(url).hostname,
        content:
          "No Tavily API key configured. Using URL-derived fallback content for local MVP development.",
      },
    ];
  }

  const client = tavily({ apiKey });
  const extractResult = await client.extract([url], {
    extractDepth: "basic",
  });

  const pages: ExtractedPage[] =
    extractResult.results?.map((result) => ({
      url: result.url,
      title: result.title ?? undefined,
      content: result.rawContent ?? "",
    })) ?? [];

  if (pages.length > 0 && pages.some((page) => page.content.length > 500)) {
    return pages;
  }

  const hostname = new URL(url).hostname;
  const searchResult = await client.search(
    `${hostname} latest product launch product overview changelog`,
    {
      maxResults: 5,
      searchDepth: "basic",
      includeDomains: [hostname],
    },
  );

  return searchResult.results.map((result) => ({
    url: result.url,
    title: result.title ?? undefined,
    content: result.content,
  }));
}

async function researchProductPages(
  url: string,
  initialPages: ExtractedPage[],
): Promise<ExtractedPage[]> {
  const apiKey = cleanEnvSecret(process.env.TAVILY_API_KEY);

  if (!apiKey) {
    return [];
  }

  const client = tavily({ apiKey });
  const hostname = new URL(url).hostname;
  const companyHint =
    initialPages
      .map((page) => page.title)
      .find(Boolean)
      ?.split(/[|-]/)[0]
      ?.trim() || hostname;
  const searchResult = await client.search(
    `${companyHint} product docs quickstart changelog developer workflow`,
    {
      maxResults: 5,
      searchDepth: "basic",
      includeDomains: [hostname],
    },
  );
  const urls = Array.from(
    new Set(
      searchResult.results
        .map((result) => result.url)
        .filter((resultUrl) => scoreProductUrl(resultUrl) > 0),
    ),
  ).slice(0, 4);

  if (urls.length === 0) {
    return [];
  }

  const extractResult = await client.extract(urls, {
    extractDepth: "basic",
    query:
      "Extract product names, recent launches, docs steps, API/SDK workflows, dashboard workflows, and concrete demoable technical actions.",
    chunksPerSource: 1,
  });

  return (
    extractResult.results?.map((result) => ({
      url: result.url,
      title: result.title ?? undefined,
      content: result.rawContent ?? "",
    })) ?? []
  );
}

function dedupePages(pages: ExtractedPage[]): ExtractedPage[] {
  const byUrl = new Map<string, ExtractedPage>();

  for (const page of pages) {
    const existing = byUrl.get(page.url);

    if (!existing || page.content.length > existing.content.length) {
      byUrl.set(page.url, page);
    }
  }

  return Array.from(byUrl.values()).sort(
    (left, right) => scoreProductPage(right) - scoreProductPage(left),
  );
}

function scoreProductUrl(url: string): number {
  return [
    /\/(product|platform|solutions|features|docs|developers)\b/i,
    /\/(blog|changelog|release|launch|news|updates)\b/i,
    /\/(integrations|sdk|api|quickstart|guides?)\b/i,
  ].reduce((score, pattern) => score + (pattern.test(url) ? 1 : 0), 0);
}

function createFallbackProductBrief(url: string, pages: ExtractedPage[]): ProductBrief {
  const hostname = new URL(url).hostname.replace(/^www\./, "");
  const companyName = hostname
    .split(".")[0]
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  const positioning = inferPositioning(pages);
  const productName = inferProductName(companyName, pages);
  const workflow = inferTechnicalWorkflow(productName, positioning, pages);

  return {
    companyName,
    productName,
    productSummary: `${companyName} is positioned around ${positioning}.`,
    audience: inferAudience(pages),
    primaryUseCase: workflow,
    proofPoints: inferProofPoints(pages, positioning),
    researchBrief: `${productName} can be demoed as a focused technical workflow: ${workflow}. Anchor the recording in the product docs or dashboard, use realistic sample data, and end on the concrete result a developer would inspect.`,
    sourceUrls: [url],
  };
}

function inferPositioning(pages: ExtractedPage[]): string {
  const cleanTitles = pages
    .map((page) => cleanPageTitle(page.title))
    .filter((title): title is string => Boolean(title))
    .filter((title) => !/registration|download logo|privacy|terms/i.test(title));
  const homeTitle = cleanTitles.find((title) =>
    /observability|evaluation|platform|developer|api|sdk|agent|llm|ai/i.test(title),
  );

  return (
    homeTitle?.replace(/\s*[|-]\s*.*$/, "") ??
    "a developer-facing product workflow that should be shown through setup, instrumentation, and a visible result"
  );
}

function inferProductName(companyName: string, pages: ExtractedPage[]): string {
  const text = pages
    .map((page) => `${page.url}\n${page.title ?? ""}\n${page.content.slice(0, 2000)}`)
    .join("\n");
  const brandedProduct = text.match(
    new RegExp(`\\b${escapeRegExp(companyName)}\\s+([A-Z][A-Za-z0-9-]{1,20})\\b`),
  );
  const brandedProductName = brandedProduct?.[1];

  if (brandedProductName && !/LLM|AI|API|SDK/.test(brandedProductName)) {
    return `${companyName} ${brandedProductName}`;
  }

  const docsSegment = pages
    .map((page) => page.url.match(/\/docs\/([^/?#]+)/i)?.[1])
    .find(
      (segment): segment is string =>
        typeof segment === "string" && !/docs|api|guides|reference/i.test(segment),
    );

  if (docsSegment) {
    return `${companyName} ${formatProductSegment(docsSegment)}`;
  }

  return companyName;
}

function inferTechnicalWorkflow(
  productName: string,
  positioning: string,
  pages: ExtractedPage[],
): string {
  const text = pages.map((page) => page.content).join(" ").toLowerCase();

  if (/trace|tracing|span|otel|opentelemetry/.test(text)) {
    return `instrument a small application or agent, send traces to ${productName}, and inspect latency, errors, or span-level behavior`;
  }

  if (/eval|evaluation|dataset|experiment|prompt/.test(text)) {
    return `create an evaluation dataset, run a prompt or model experiment, and compare quality signals in ${productName}`;
  }

  if (/monitor|observability|dashboard|alert/.test(text)) {
    return `connect a sample service, open the observability dashboard, and investigate one live quality or performance issue`;
  }

  return `turn ${positioning} into one setup-to-result developer workflow`;
}

function inferAudience(pages: ExtractedPage[]): string {
  const text = pages.map((page) => page.content).join(" ").toLowerCase();

  if (/ml engineer|ai engineer|llm|agent/.test(text)) {
    return "AI engineers, ML platform teams, and technical evaluators";
  }

  if (/developer|api|sdk|docs/.test(text)) {
    return "developers, DevRel teams, and technical evaluators";
  }

  return "technical product evaluators and DevRel teams";
}

function inferProofPoints(pages: ExtractedPage[], positioning: string): string[] {
  const proofPoints = [
    positioning,
    ...pages
      .map((page) => cleanPageTitle(page.title))
      .filter((title): title is string => Boolean(title))
      .filter((title) => /docs|release|changelog|observability|evaluation|platform/i.test(title)),
  ];

  return Array.from(new Set(proofPoints)).slice(0, 6);
}

function cleanPageTitle(title: string | undefined): string | undefined {
  const cleaned = title
    ?.replace(/\[[^\]]+]\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || /download logo|registration is open/i.test(cleaned)) {
    return undefined;
  }

  return cleaned;
}

function formatProductSegment(segment: string): string {
  return segment.length <= 3
    ? segment.toUpperCase()
    : segment
        .split(/[-_]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
