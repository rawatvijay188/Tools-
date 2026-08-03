import type { ClickTarget, Slide } from "@/types/manifest";
import { effectClassName } from "./effect-class";

export function shapeKey(shapeId: string): string {
  return shapeId;
}

export function paragraphKey(shapeId: string, paragraphIndex: number): string {
  return `${shapeId}:${paragraphIndex}`;
}

export function targetKey(target: ClickTarget): string {
  return target.paragraphIndex !== undefined
    ? paragraphKey(target.shapeId, target.paragraphIndex)
    : shapeKey(target.shapeId);
}

/** Maps every animated element's key to the click-target that reveals it. */
export function buildTargetMap(slide: Slide): Map<string, ClickTarget> {
  const map = new Map<string, ClickTarget>();
  for (const step of slide.clickSequence) {
    for (const target of step.targets) {
      map.set(targetKey(target), target);
    }
  }
  return map;
}

/** All element keys revealed once steps 0..stepIndex (inclusive) have fired. -1 means nothing revealed yet. */
export function cumulativeRevealedKeys(slide: Slide, stepIndex: number): Set<string> {
  const keys = new Set<string>();
  for (let i = 0; i <= stepIndex && i < slide.clickSequence.length; i++) {
    for (const target of slide.clickSequence[i].targets) {
      keys.add(targetKey(target));
    }
  }
  return keys;
}

/** Just the element keys newly revealed by a single step (used to trigger the CSS animation). */
export function stepDeltaKeys(slide: Slide, stepIndex: number): Set<string> {
  const keys = new Set<string>();
  if (stepIndex < 0 || stepIndex >= slide.clickSequence.length) return keys;
  for (const target of slide.clickSequence[stepIndex].targets) {
    keys.add(targetKey(target));
  }
  return keys;
}

export interface RevealResult {
  hidden: boolean;
  className: string | null;
  durationMs: number;
  delayMs: number;
}

const DEFAULT_DURATION_MS = 400;

/** Decides, for one animated element, whether it's hidden, showing statically, or should play its entrance animation right now. */
export function computeRevealState(
  key: string,
  initiallyHidden: boolean | undefined,
  revealedKeys: Set<string>,
  justRevealedKeys: Set<string>,
  targetMap: Map<string, ClickTarget>,
): RevealResult {
  if (!initiallyHidden) {
    return { hidden: false, className: null, durationMs: 0, delayMs: 0 };
  }
  if (!revealedKeys.has(key)) {
    return { hidden: true, className: null, durationMs: 0, delayMs: 0 };
  }
  if (!justRevealedKeys.has(key)) {
    return { hidden: false, className: null, durationMs: 0, delayMs: 0 };
  }
  const target = targetMap.get(key);
  const className = target ? effectClassName(target.effect, target.direction) : null;
  return {
    hidden: false,
    className,
    durationMs: target?.durationMs || DEFAULT_DURATION_MS,
    delayMs: target?.delayMs ?? 0,
  };
}
