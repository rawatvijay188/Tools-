import type { EffectDirection, EntranceEffect } from "@/types/manifest";

// Effects with no direct CSS analog fall back to a fade so nothing silently
// fails to reveal (documented v1 approximation - see plan scope limits).
export function effectClassName(effect: EntranceEffect, direction: EffectDirection): string | null {
  switch (effect) {
    case "appear":
      return null; // instant, no animation class
    case "fade":
    case "blinds":
    case "checkerboard":
    case "wheel":
    case "plus":
    case "strips":
    case "dissolve":
      return "slide-anim anim-fade";
    case "zoom":
      return "slide-anim anim-zoom";
    case "spin":
      return "slide-anim anim-spin";
    case "circle":
      return "slide-anim anim-circle";
    case "diamond":
      return "slide-anim anim-diamond";
    case "box":
      return "slide-anim anim-box";
    case "flyIn":
      return `slide-anim anim-fly-${direction ?? "bottom"}`;
    case "wipe":
      return `slide-anim anim-wipe-${direction && ["left", "right", "top", "bottom"].includes(direction) ? direction : "right"}`;
    default:
      return "slide-anim anim-fade";
  }
}
