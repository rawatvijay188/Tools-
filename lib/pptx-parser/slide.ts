import type JSZip from "jszip";
import { readXml, readBase64, mimeForPath } from "./zip";
import { readRels, type RelsMap } from "./rels";
import { resolveFill, resolveFont, type Theme } from "./theme";
import { asArray, attr, child, text as textOf, type XmlNode } from "./xml-helpers";
import { emuToPx, centipointsToPt } from "./units";
import type { Paragraph, Shape, SlideBackground, TextRun } from "@/types/manifest";

interface GroupTransform {
  offXEmu: number;
  offYEmu: number;
  scaleX: number;
  scaleY: number;
}

const IDENTITY_TRANSFORM: GroupTransform = { offXEmu: 0, offYEmu: 0, scaleX: 1, scaleY: 1 };

interface XfrmResult {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
}

function readXfrm(spPr: XmlNode | undefined, transform: GroupTransform): XfrmResult | undefined {
  const xfrm = child(spPr, "a:xfrm");
  if (!xfrm) return undefined;
  const off = child(xfrm, "a:off");
  const ext = child(xfrm, "a:ext");
  if (!off || !ext) return undefined;

  const xEmu = Number(attr(off, "x") ?? "0");
  const yEmu = Number(attr(off, "y") ?? "0");
  const cxEmu = Number(attr(ext, "cx") ?? "0");
  const cyEmu = Number(attr(ext, "cy") ?? "0");

  const absXEmu = transform.offXEmu + xEmu * transform.scaleX;
  const absYEmu = transform.offYEmu + yEmu * transform.scaleY;
  const absCxEmu = cxEmu * transform.scaleX;
  const absCyEmu = cyEmu * transform.scaleY;

  const rotAttr = attr(xfrm, "rot");
  const rotation = rotAttr ? Number(rotAttr) / 60000 : undefined; // 60,000ths of a degree

  return {
    x: emuToPx(absXEmu),
    y: emuToPx(absYEmu),
    width: emuToPx(absCxEmu),
    height: emuToPx(absCyEmu),
    rotation,
  };
}

function readGroupChildTransform(grpSpPr: XmlNode | undefined, parent: GroupTransform): GroupTransform {
  const xfrm = child(grpSpPr, "a:xfrm");
  if (!xfrm) return parent;
  const off = child(xfrm, "a:off");
  const ext = child(xfrm, "a:ext");
  const chOff = child(xfrm, "a:chOff");
  const chExt = child(xfrm, "a:chExt");
  if (!off || !ext || !chOff || !chExt) return parent;

  const offXEmu = parent.offXEmu + Number(attr(off, "x") ?? "0") * parent.scaleX;
  const offYEmu = parent.offYEmu + Number(attr(off, "y") ?? "0") * parent.scaleY;
  const cx = Number(attr(ext, "cx") ?? "1");
  const cy = Number(attr(ext, "cy") ?? "1");
  const chCx = Number(attr(chExt, "cx") ?? String(cx)) || 1;
  const chCy = Number(attr(chExt, "cy") ?? String(cy)) || 1;
  const chOffX = Number(attr(chOff, "x") ?? "0");
  const chOffY = Number(attr(chOff, "y") ?? "0");

  const scaleX = (cx / chCx) * parent.scaleX;
  const scaleY = (cy / chCy) * parent.scaleY;

  return {
    offXEmu: offXEmu - chOffX * scaleX,
    offYEmu: offYEmu - chOffY * scaleY,
    scaleX,
    scaleY,
  };
}

function shapeId(nvPr: XmlNode | undefined): { id: string; name?: string } {
  const cNvPr = child(nvPr, "p:cNvPr");
  return { id: attr(cNvPr, "id") ?? "", name: attr(cNvPr, "name") };
}

function parseParagraphs(txBody: XmlNode | undefined, theme: Theme): Paragraph[] {
  if (!txBody) return [];
  const paragraphs = asArray(txBody["a:p"] as XmlNode | XmlNode[] | undefined);

  return paragraphs.map((p, index) => {
    const pPr = child(p, "a:pPr");
    const algnAttr = attr(pPr, "algn");
    const align =
      algnAttr === "ctr" ? "center" : algnAttr === "r" ? "right" : algnAttr === "just" ? "justify" : "left";

    const buNone = child(pPr, "a:buNone");
    const buChar = child(pPr, "a:buChar");
    const buAutoNum = child(pPr, "a:buAutoNum");
    const bullet = !buNone && (Boolean(buChar) || Boolean(buAutoNum));

    const defRPr = child(pPr, "a:defRPr");
    const runNodes = asArray(p["a:r"] as XmlNode | XmlNode[] | undefined);
    const runs: TextRun[] = runNodes.map((r) => {
      const rPr = (child(r, "a:rPr") ?? defRPr) as XmlNode | undefined;
      const szAttr = attr(rPr, "sz");
      const solidFill = child(rPr, "a:solidFill");
      const latin = child(rPr, "a:latin");

      return {
        text: textOf(child(r, "a:t")),
        bold: attr(rPr, "b") === "1",
        italic: attr(rPr, "i") === "1",
        underline: Boolean(attr(rPr, "u")) && attr(rPr, "u") !== "none",
        size: szAttr ? centipointsToPt(Number(szAttr)) : undefined,
        color: resolveFill(solidFill, theme),
        fontFamily: resolveFont(attr(latin, "typeface"), theme),
      };
    });

    // a:br (explicit line break) - represent as an empty-text run with a newline marker.
    if (p["a:br"] !== undefined && runs.length > 0) {
      runs.push({ text: "\n" });
    }

    return { index, runs, align, bullet };
  });
}

function parseBackground(cSld: XmlNode | undefined, theme: Theme): SlideBackground {
  const bg = child(cSld, "p:bg");
  const bgPr = child(bg, "p:bgPr");
  const solidFill = child(bgPr, "a:solidFill");
  const color = resolveFill(solidFill, theme);
  if (color) return { type: "solid", color };
  return { type: "none" };
}

interface WalkContext {
  zip: JSZip;
  rels: RelsMap;
  theme: Theme;
}

async function walkShapeTree(nodes: XmlNode, transform: GroupTransform, ctx: WalkContext): Promise<Shape[]> {
  const shapes: Shape[] = [];

  const sps = asArray(nodes["p:sp"] as XmlNode | XmlNode[] | undefined);
  for (const sp of sps) {
    const { id, name } = shapeId(child(sp, "p:nvSpPr"));
    if (!id) continue;
    const spPr = child(sp, "p:spPr");
    const xfrm = readXfrm(spPr, transform);
    const txBody = child(sp, "p:txBody");
    const paragraphs = parseParagraphs(txBody, ctx.theme);
    if (!xfrm) continue; // v1: skip shapes without explicit position (see scope limits)
    shapes.push({
      type: "text",
      id,
      name,
      x: xfrm.x,
      y: xfrm.y,
      width: xfrm.width,
      height: xfrm.height,
      rotation: xfrm.rotation,
      paragraphs,
    });
  }

  const pics = asArray(nodes["p:pic"] as XmlNode | XmlNode[] | undefined);
  for (const pic of pics) {
    const { id, name } = shapeId(child(pic, "p:nvPicPr"));
    if (!id) continue;
    const spPr = child(pic, "p:spPr");
    const xfrm = readXfrm(spPr, transform);
    if (!xfrm) continue;
    const blipFill = child(pic, "p:blipFill");
    const blip = child(blipFill, "a:blip");
    const embedId = attr(blip, "r:embed");
    let src = "";
    if (embedId) {
      const mediaPath = ctx.rels.get(embedId);
      if (mediaPath) {
        const b64 = await readBase64(ctx.zip, mediaPath);
        if (b64) src = `data:${mimeForPath(mediaPath)};base64,${b64}`;
      }
    }
    if (!src) continue;
    shapes.push({
      type: "image",
      id,
      name,
      x: xfrm.x,
      y: xfrm.y,
      width: xfrm.width,
      height: xfrm.height,
      rotation: xfrm.rotation,
      src,
    });
  }

  const frames = asArray(nodes["p:graphicFrame"] as XmlNode | XmlNode[] | undefined);
  for (const frame of frames) {
    const { id, name } = shapeId(child(frame, "p:nvGraphicFramePr"));
    if (!id) continue;
    const xfrm = readXfrm(frame, transform); // graphicFrame has xfrm directly, not under spPr
    if (!xfrm) continue;
    const graphic = child(frame, "a:graphic");
    const graphicData = child(graphic, "a:graphicData");
    const uri = attr(graphicData, "uri") ?? "";
    const label = uri.includes("table")
      ? "Table"
      : uri.includes("chart")
        ? "Chart"
        : uri.includes("diagram")
          ? "SmartArt"
          : "Embedded object";
    shapes.push({
      type: "placeholder",
      id,
      name,
      x: xfrm.x,
      y: xfrm.y,
      width: xfrm.width,
      height: xfrm.height,
      label,
    });
  }

  const groups = asArray(nodes["p:grpSp"] as XmlNode | XmlNode[] | undefined);
  for (const grp of groups) {
    const grpSpPr = child(grp, "p:grpSpPr");
    const childTransform = readGroupChildTransform(grpSpPr, transform);
    const childShapes = await walkShapeTree(grp, childTransform, ctx);
    shapes.push(...childShapes);
  }

  return shapes;
}

export async function readSlide(
  zip: JSZip,
  slidePath: string,
  theme: Theme,
): Promise<{ background: SlideBackground; shapes: Shape[] }> {
  const doc = await readXml(zip, slidePath);
  if (!doc) return { background: { type: "none" }, shapes: [] };

  const sld = doc["p:sld"] as XmlNode;
  const cSld = child(sld, "p:cSld");
  const spTree = child(cSld, "p:spTree");
  const rels = await readRels(zip, slidePath);

  const background = parseBackground(cSld, theme);
  const shapes = spTree ? await walkShapeTree(spTree, IDENTITY_TRANSFORM, { zip, rels, theme }) : [];

  return { background, shapes };
}

export function getSlideTimingNode(doc: XmlNode | undefined): XmlNode | undefined {
  const sld = doc?.["p:sld"] as XmlNode | undefined;
  return child(sld, "p:timing");
}
