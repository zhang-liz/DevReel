import type { BrandGuide } from "@/lib/schemas";

const HEX_COLOR_PATTERN = /#(?:[0-9a-fA-F]{3}){1,2}\b/g;
const CODE_LIKE_PATTERN =
  /[{}`;]|className=|function\s+\w+|const\s+\w+|--[\w-]+:|<\/?[a-z][\s\S]*?>/i;
const EXTRACTION_METADATA_PATTERN =
  /\bURL:\s*https?:\/\/|\bTITLE:\s*|\[[^\]]+]\(https?:\/\/|download logo|registration is open/i;

export function inferBrandGuideFromText(text: string, url: string): BrandGuide {
  const colors = Array.from(new Set(text.match(HEX_COLOR_PATTERN) ?? []))
    .filter((color) => !["#fff", "#ffffff", "#000", "#000000"].includes(color.toLowerCase()))
    .slice(0, 3);

  const hostname = new URL(url).hostname.replace(/^www\./, "");
  const hasDeveloperLanguage = /api|developer|docs|workflow|automation|platform/i.test(text);
  const hasEnterpriseLanguage = /enterprise|security|compliance|scale|teams/i.test(text);

  return {
    colors: {
      primary: colors[0] ?? "#15130f",
      secondary: colors[1] ?? "#3f5a4d",
      accent: colors[2] ?? "#c96e37",
      background: "#f7f2e8",
      text: "#15130f",
    },
    typography: {
      headline: hasEnterpriseLanguage ? "Precise editorial sans" : "Confident display serif",
      body: "Clear product sans",
      cues: [
        "Large headline scale",
        "Short scannable sections",
        "High-contrast labels",
      ],
    },
    toneOfVoice: [
      hasDeveloperLanguage ? "developer-literate" : "product-led",
      hasEnterpriseLanguage ? "credible" : "direct",
      "confident",
      "use-case focused",
    ],
    visualStyle: [
      "clean product surfaces",
      "structured screenshots",
      "subtle depth",
      "high signal annotations",
    ],
    messagingPatterns: [
      `Lead with the practical outcome for ${hostname}.`,
      "Name the workflow pain before showing the product moment.",
      "Use proof points as quick overlays rather than long narration.",
    ],
  };
}

export function cleanVisibleMessaging(value: string, fallback: string): string {
  const cleaned = value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/?[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (
    !cleaned ||
    CODE_LIKE_PATTERN.test(cleaned) ||
    EXTRACTION_METADATA_PATTERN.test(cleaned) ||
    cleaned.length > 420
  ) {
    return fallback;
  }

  return cleaned;
}
