import type { EffectDirection, EntranceEffect } from "@/types/manifest";

// PowerPoint's presetID is a bare int with no published enum (confirmed against
// the OOXML XSDs), so effect classification is driven by the *shape* of the
// animation behavior node (p:set / p:animEffect@filter / p:anim / p:animScale /
// p:animRot) rather than presetID, which is only kept as a debugging hint.

const FILTER_BASE_TO_EFFECT: Record<string, EntranceEffect> = {
  fade: "fade",
  wipe: "wipe",
  circle: "circle",
  diamond: "diamond",
  plus: "plus",
  blinds: "blinds",
  checkerboard: "checkerboard",
  wheel: "wheel",
  box: "box",
  strips: "strips",
  barn: "strips",
  dissolve: "dissolve",
  slide: "wipe",
  split: "wipe",
};

const DIRECTION_TOKENS: Record<string, EffectDirection> = {
  left: "left",
  right: "right",
  top: "top",
  down: "bottom",
  bottom: "bottom",
  up: "top",
  topleft: "topLeft",
  topright: "topRight",
  bottomleft: "bottomLeft",
  bottomright: "bottomRight",
  downleft: "bottomLeft",
  downright: "bottomRight",
  in: null,
  out: null,
};

/** Parses a filter string like "wipe(right)" or "blinds(horizontal)" into {base, direction}. */
export function classifyFilter(filter: string): { effect: EntranceEffect; direction: EffectDirection } {
  const match = filter.match(/^([a-zA-Z]+)(?:\(([^)]*)\))?/);
  const base = (match?.[1] ?? filter).toLowerCase();
  const param = match?.[2]?.toLowerCase();

  const effect = FILTER_BASE_TO_EFFECT[base] ?? "fade";

  let direction: EffectDirection = null;
  if (param) {
    for (const token of param.split(/[,\s]+/)) {
      if (DIRECTION_TOKENS[token] !== undefined) {
        direction = DIRECTION_TOKENS[token];
        break;
      }
    }
  }

  return { effect, direction };
}

/** Infers a Fly In direction from p:anim's tavLst start value on ppt_x/ppt_y. */
export function flyInDirectionFromOffset(attrName: string, fromValue: number): EffectDirection {
  if (attrName === "ppt_x") return fromValue < 0 ? "left" : "right";
  if (attrName === "ppt_y") return fromValue < 0 ? "top" : "bottom";
  return null;
}
