import type { BrandGuide } from "@/lib/schemas";

type SiteBrandAssets = {
  colors: string[];
  fonts: string[];
  evidence: string;
};

const CSS_URL_PATTERN =
  /<link\b[^>]*rel=["'][^"']*stylesheet[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
const STYLE_BLOCK_PATTERN = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const HEX_COLOR_PATTERN = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const RGB_COLOR_PATTERN =
  /rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:[\s,/]+(?:0?\.\d+|1(?:\.0)?|0))?\s*\)/gi;
const FONT_FAMILY_PATTERN = /font-family\s*:\s*([^;}{]+)/gi;
const META_THEME_PATTERN =
  /<meta\b[^>]*name=["']theme-color["'][^>]*content=["']([^"']+)["'][^>]*>/gi;
const CLASS_NAME_COLOR_PATTERN =
  /\.(?:bg|text|border|from|to|via|fill|stroke)-\[#([0-9a-fA-F]{3,8})\]/g;

const GENERIC_FONT_FAMILIES = new Set([
  "sans-serif",
  "serif",
  "monospace",
  "system-ui",
  "-apple-system",
  "blinkmacsystemfont",
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
]);

export async function extractSiteBrandAssets(url: string): Promise<SiteBrandAssets> {
  try {
    const html = await fetchText(url);
    const baseUrl = new URL(url);
    const stylesheetUrls = Array.from(html.matchAll(CSS_URL_PATTERN))
      .map((match) => resolveUrl(match[1], baseUrl))
      .filter((href): href is string => Boolean(href))
      .slice(0, 8);

    const inlineStyles = Array.from(html.matchAll(STYLE_BLOCK_PATTERN)).map(
      (match) => match[1],
    );
    const remoteStyles = await Promise.all(
      stylesheetUrls.map((stylesheetUrl) => fetchText(stylesheetUrl).catch(() => "")),
    );
    const css = [html, ...inlineStyles, ...remoteStyles].join("\n").slice(0, 260000);

    return {
      colors: rankColors(extractColors(css)),
      fonts: extractFonts(css),
      evidence: buildEvidence(css),
    };
  } catch {
    return {
      colors: [],
      fonts: [],
      evidence: "Website HTML and CSS brand assets could not be fetched directly.",
    };
  }
}

export function mergeBrandAssetsIntoGuide(
  brandGuide: BrandGuide,
  assets: SiteBrandAssets,
): BrandGuide {
  const colors = assets.colors;
  const fonts = assets.fonts;

  return {
    ...brandGuide,
    colors: {
      primary: colors[0] ?? brandGuide.colors.primary,
      secondary: colors[1] ?? brandGuide.colors.secondary,
      accent: colors[2] ?? brandGuide.colors.accent,
      background: pickLightColor(colors) ?? brandGuide.colors.background,
      text: pickDarkColor(colors) ?? brandGuide.colors.text,
    },
    typography: {
      headline: fonts[0]
        ? `${fonts[0]} or closest visual match`
        : brandGuide.typography.headline,
      body: fonts[1] ? `${fonts[1]} or closest visual match` : brandGuide.typography.body,
      cues: Array.from(
        new Set([
          ...brandGuide.typography.cues,
          ...(fonts.length > 0
            ? [`Detected website font families: ${fonts.slice(0, 4).join(", ")}`]
            : []),
        ]),
      ).slice(0, 6),
    },
  };
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      accept: "text/html, text/css;q=0.9, */*;q=0.8",
      "user-agent":
        "Mozilla/5.0 (compatible; DevReelBrandAnalyzer/1.0; +https://example.com)",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Unable to fetch ${url}`);
  }

  return response.text();
}

function resolveUrl(href: string, baseUrl: URL): string | undefined {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return undefined;
  }
}

function extractColors(input: string): string[] {
  const hexColors = Array.from(input.matchAll(HEX_COLOR_PATTERN)).map((match) =>
    normalizeHexColor(match[0]),
  );
  const rgbColors = Array.from(input.matchAll(RGB_COLOR_PATTERN)).map((match) =>
    rgbToHex(Number(match[1]), Number(match[2]), Number(match[3])),
  );
  const themeColors = Array.from(input.matchAll(META_THEME_PATTERN)).map((match) =>
    normalizeHexColor(match[1]),
  );
  const classColors = Array.from(input.matchAll(CLASS_NAME_COLOR_PATTERN)).map(
    (match) => normalizeHexColor(`#${match[1]}`),
  );

  return [...themeColors, ...classColors, ...hexColors, ...rgbColors].filter(isUsableColor);
}

function rankColors(colors: string[]): string[] {
  const counts = new Map<string, number>();

  for (const color of colors) {
    counts.set(color, (counts.get(color) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .filter(([color]) => {
      const { saturation, lightness } = hslFromHex(color);
      return saturation > 0.08 && lightness > 0.08 && lightness < 0.94;
    })
    .sort((left, right) => {
      const leftHsl = hslFromHex(left[0]);
      const rightHsl = hslFromHex(right[0]);
      const leftScore = left[1] + leftHsl.saturation * 8 - Math.abs(leftHsl.lightness - 0.48);
      const rightScore =
        right[1] + rightHsl.saturation * 8 - Math.abs(rightHsl.lightness - 0.48);

      return rightScore - leftScore;
    })
    .map(([color]) => color)
    .slice(0, 8);
}

function extractFonts(input: string): string[] {
  const families = Array.from(input.matchAll(FONT_FAMILY_PATTERN))
    .flatMap((match) => match[1].split(","))
    .map((font) => font.trim().replace(/^["']|["']$/g, "").toLowerCase())
    .filter((font) => font && !font.includes("var(") && !GENERIC_FONT_FAMILIES.has(font))
    .map(toTitleCase);

  return Array.from(new Set(families)).slice(0, 6);
}

function buildEvidence(css: string): string {
  const colors = rankColors(extractColors(css)).slice(0, 6);
  const fonts = extractFonts(css).slice(0, 6);

  return [
    colors.length > 0 ? `Detected website colors: ${colors.join(", ")}` : undefined,
    fonts.length > 0 ? `Detected website fonts: ${fonts.join(", ")}` : undefined,
  ]
    .filter(Boolean)
    .join("\n");
}

function normalizeHexColor(color: string): string {
  const hex = color.trim().toLowerCase();

  if (!hex.startsWith("#")) return hex;
  if (hex.length === 4 || hex.length === 5) {
    return `#${hex
      .slice(1, 4)
      .split("")
      .map((char) => char + char)
      .join("")}`;
  }

  return hex.slice(0, 7);
}

function rgbToHex(red: number, green: number, blue: number): string {
  return `#${[red, green, blue]
    .map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0"))
    .join("")}`;
}

function isUsableColor(color: string): boolean {
  return /^#[0-9a-f]{6}$/.test(color) && !["#ffffff", "#000000"].includes(color);
}

function pickLightColor(colors: string[]): string | undefined {
  return colors.find((color) => hslFromHex(color).lightness > 0.78);
}

function pickDarkColor(colors: string[]): string | undefined {
  return colors.find((color) => hslFromHex(color).lightness < 0.22);
}

function hslFromHex(hex: string) {
  const red = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const green = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation =
    delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));

  return { saturation, lightness };
}

function toTitleCase(value: string): string {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}
