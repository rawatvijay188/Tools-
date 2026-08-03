import type { ClickStep, ClickTarget, EffectDirection, EntranceEffect } from "@/types/manifest";
import { asArray, attr, child, type XmlNode } from "./xml-helpers";
import { classifyFilter, flyInDirectionFromOffset } from "./animation-mapping";

const LEAF_TAGS = ["p:set", "p:animEffect", "p:anim", "p:animScale", "p:animRot"] as const;

function getDur(cBhvr: XmlNode | undefined): number {
  const cTn = child(cBhvr, "p:cTn");
  const dur = attr(cTn, "dur");
  if (!dur || dur === "indefinite") return 0;
  const n = Number(dur);
  return Number.isFinite(n) ? n : 0;
}

function getDelay(cBhvr: XmlNode | undefined): number {
  const cTn = child(cBhvr, "p:cTn");
  const stCondLst = child(cTn, "p:stCondLst");
  const cond = child(stCondLst, "p:cond");
  const delay = attr(cond, "delay");
  if (!delay || delay === "indefinite") return 0;
  const n = Number(delay);
  return Number.isFinite(n) ? n : 0;
}

function getTarget(cBhvr: XmlNode | undefined): { shapeId: string; paragraphIndex?: number } | undefined {
  const tgtEl = child(cBhvr, "p:tgtEl");
  const spTgt = child(tgtEl, "p:spTgt");
  const shapeId = attr(spTgt, "spid");
  if (!shapeId) return undefined;

  const txEl = child(spTgt, "p:txEl");
  const pRg = child(txEl, "p:pRg");
  const st = attr(pRg, "st");
  const paragraphIndex = st !== undefined ? Number(st) : undefined;

  return { shapeId, paragraphIndex };
}

function classifyLeaf(tag: string, node: XmlNode): { effect: EntranceEffect; direction: EffectDirection } {
  if (tag === "p:set") return { effect: "appear", direction: null };

  if (tag === "p:animEffect") {
    const filter = attr(node, "filter");
    if (filter) return classifyFilter(filter);
    return { effect: "fade", direction: null };
  }

  if (tag === "p:anim") {
    const cBhvr = child(node, "p:cBhvr");
    const attrNameLst = child(cBhvr, "p:attrNameLst");
    const attrName = (child(attrNameLst, "p:attrName") as unknown as string) ?? "";
    const tavLst = child(node, "p:tavLst");
    const tavs = asArray(tavLst?.["p:tav"] as XmlNode | XmlNode[] | undefined);
    const firstVal = child(child(tavs[0], "p:val"), "p:fltVal");
    const fromValue = Number(attr(firstVal, "val") ?? "0");
    const direction = flyInDirectionFromOffset(String(attrName), fromValue);
    return { effect: "flyIn", direction };
  }

  if (tag === "p:animScale") return { effect: "zoom", direction: null };
  if (tag === "p:animRot") return { effect: "spin", direction: null };

  return { effect: "fade", direction: null };
}

function extractTarget(tag: string, node: XmlNode): ClickTarget | undefined {
  const cBhvr = child(node, "p:cBhvr");
  const target = getTarget(cBhvr);
  if (!target) return undefined;

  const { effect, direction } = classifyLeaf(tag, node);
  return {
    shapeId: target.shapeId,
    paragraphIndex: target.paragraphIndex,
    effect,
    direction,
    durationMs: getDur(cBhvr),
    delayMs: getDelay(cBhvr),
  };
}

/**
 * DFS the timing tree. Each cTn with nodeType="clickEffect" opens a new step;
 * leaves under it are collected into that step *unless* a nested clickEffect
 * is encountered, which opens its own (later) step instead. Empty steps
 * (pure structural wrappers) are dropped afterwards.
 */
function walk(node: XmlNode, steps: ClickTarget[][], currentStep: ClickTarget[] | null): void {
  for (const tag of LEAF_TAGS) {
    if (node[tag] !== undefined) {
      const leaves = asArray(node[tag] as XmlNode | XmlNode[]);
      for (const leaf of leaves) {
        const target = extractTarget(tag, leaf);
        if (target && currentStep) currentStep.push(target);
      }
    }
  }

  const cTn = getCTn(node);
  if (cTn) {
    const nodeType = attr(cTn, "nodeType");
    if (nodeType === "clickEffect") {
      const newStep: ClickTarget[] = [];
      steps.push(newStep);
      const childTnLst = child(cTn, "p:childTnLst");
      if (childTnLst) walk(childTnLst, steps, newStep);
      return;
    }
    const childTnLst = child(cTn, "p:childTnLst");
    if (childTnLst) walk(childTnLst, steps, currentStep);
    return;
  }

  const pars = asArray(node["p:par"] as XmlNode | XmlNode[] | undefined);
  for (const par of pars) {
    walk(par, steps, currentStep);
  }
}

function getCTn(node: XmlNode): XmlNode | undefined {
  return child(node, "p:cTn");
}

// A single PowerPoint entrance animation is often represented as *two* sibling
// behaviors targeting the same shape/paragraph: a p:set (bookkeeping, marks
// style.visibility=visible) plus the real visual behavior (p:animEffect /
// p:anim / p:animScale / p:animRot). Collapse those pairs down to one target,
// preferring the visual effect over the "appear" bookkeeping placeholder.
function dedupeStep(targets: ClickTarget[]): ClickTarget[] {
  const byKey = new Map<string, ClickTarget>();
  for (const target of targets) {
    const key = `${target.shapeId}:${target.paragraphIndex ?? ""}`;
    const existing = byKey.get(key);
    if (!existing || existing.effect === "appear") {
      byKey.set(key, target);
    }
  }
  return [...byKey.values()];
}

export function buildClickSequence(timing: XmlNode | undefined): ClickStep[] {
  if (!timing) return [];

  const tnLst = child(timing, "p:tnLst");
  if (!tnLst) return [];

  const rootPars = asArray(tnLst["p:par"] as XmlNode | XmlNode[] | undefined);
  const steps: ClickTarget[][] = [];

  for (const rootPar of rootPars) {
    const rootCTn = child(rootPar, "p:cTn");
    const childTnLst = child(rootCTn, "p:childTnLst");
    if (!childTnLst) continue;
    // Find the mainSeq (skip interactiveSeq - out of scope for v1).
    const seqs = asArray(childTnLst["p:seq"] as XmlNode | XmlNode[] | undefined);
    for (const seq of seqs) {
      const seqCTn = child(seq, "p:cTn");
      if (attr(seqCTn, "nodeType") !== "mainSeq") continue;
      const seqChildTnLst = child(seqCTn, "p:childTnLst");
      if (seqChildTnLst) walk(seqChildTnLst, steps, null);
    }
  }

  return steps
    .filter((leaves) => leaves.length > 0)
    .map((targets, stepIndex) => ({ stepIndex, targets: dedupeStep(targets) }));
}
