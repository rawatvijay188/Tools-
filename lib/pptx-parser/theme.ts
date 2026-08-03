import type JSZip from "jszip";
import { readXml } from "./zip";
import { attr, child, type XmlNode } from "./xml-helpers";

export interface Theme {
  colors: Record<string, string>; // dk1, lt1, dk2, lt2, accent1..6, hlink, folHlink -> #rrggbb
  majorFont: string;
  minorFont: string;
}

const DEFAULT_THEME: Theme = {
  colors: {
    dk1: "#000000",
    lt1: "#FFFFFF",
    dk2: "#44546A",
    lt2: "#E7E6E6",
    accent1: "#4472C4",
    accent2: "#ED7D31",
    accent3: "#A5A5A5",
    accent4: "#FFC000",
    accent5: "#5B9BD5",
    accent6: "#70AD47",
    hlink: "#0563C1",
    folHlink: "#954F72",
  },
  majorFont: "Calibri Light",
  minorFont: "Calibri",
};

function resolveColorNode(node: XmlNode | undefined): string | undefined {
  if (!node) return undefined;
  const srgb = child(node, "a:srgbClr");
  if (srgb) {
    const val = attr(srgb, "val");
    if (val) return `#${val}`;
  }
  const sys = child(node, "a:sysClr");
  if (sys) {
    const last = attr(sys, "lastClr");
    if (last) return `#${last}`;
  }
  return undefined;
}

export async function readTheme(zip: JSZip, themePath: string): Promise<Theme> {
  const doc = await readXml(zip, themePath);
  if (!doc) return DEFAULT_THEME;

  const theme = doc["a:theme"] as XmlNode | undefined;
  const elements = child(theme, "a:themeElements");
  const clrScheme = child(elements, "a:clrScheme");
  const fontScheme = child(elements, "a:fontScheme");

  const colors = { ...DEFAULT_THEME.colors };
  if (clrScheme) {
    const keys: (keyof typeof colors)[] = [
      "dk1",
      "lt1",
      "dk2",
      "lt2",
      "accent1",
      "accent2",
      "accent3",
      "accent4",
      "accent5",
      "accent6",
      "hlink",
      "folHlink",
    ];
    for (const key of keys) {
      const resolved = resolveColorNode(child(clrScheme, `a:${key}`));
      if (resolved) colors[key] = resolved;
    }
  }

  let majorFont = DEFAULT_THEME.majorFont;
  let minorFont = DEFAULT_THEME.minorFont;
  if (fontScheme) {
    const major = child(fontScheme, "a:majorFont");
    const minor = child(fontScheme, "a:minorFont");
    const majorLatin = attr(child(major, "a:latin"), "typeface");
    const minorLatin = attr(child(minor, "a:latin"), "typeface");
    if (majorLatin) majorFont = majorLatin;
    if (minorLatin) minorFont = minorLatin;
  }

  return { colors, majorFont, minorFont };
}

// Resolves a:solidFill (containing a:srgbClr, a:schemeClr, or a:sysClr) to a hex color.
export function resolveFill(fill: XmlNode | undefined, theme: Theme): string | undefined {
  if (!fill) return undefined;
  const srgb = child(fill, "a:srgbClr");
  if (srgb) {
    const val = attr(srgb, "val");
    if (val) return `#${val}`;
  }
  const scheme = child(fill, "a:schemeClr");
  if (scheme) {
    const val = attr(scheme, "val");
    if (val === "phClr") return undefined;
    const mapped = val === "tx1" ? "dk1" : val === "bg1" ? "lt1" : val === "tx2" ? "dk2" : val === "bg2" ? "lt2" : val;
    if (mapped && theme.colors[mapped]) return theme.colors[mapped];
  }
  const sys = child(fill, "a:sysClr");
  if (sys) {
    const last = attr(sys, "lastClr");
    if (last) return `#${last}`;
  }
  return undefined;
}

// Resolves a font typeface, including the "+mj-lt" / "+mn-lt" theme placeholders.
export function resolveFont(typeface: string | undefined, theme: Theme): string | undefined {
  if (!typeface) return undefined;
  if (typeface === "+mj-lt" || typeface === "+mj-ea" || typeface === "+mj-cs") return theme.majorFont;
  if (typeface === "+mn-lt" || typeface === "+mn-ea" || typeface === "+mn-cs") return theme.minorFont;
  return typeface;
}
