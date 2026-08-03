import type JSZip from "jszip";
import { readXml } from "./zip";
import { readRels } from "./rels";
import { asArray, attr, child, type XmlNode } from "./xml-helpers";
import { emuToPx } from "./units";

export interface PresentationInfo {
  slideWidthPx: number;
  slideHeightPx: number;
  slidePaths: string[]; // ordered, e.g. "ppt/slides/slide1.xml"
}

const PRESENTATION_PATH = "ppt/presentation.xml";

export async function readPresentation(zip: JSZip): Promise<PresentationInfo> {
  const doc = await readXml(zip, PRESENTATION_PATH);
  if (!doc) {
    throw new Error("Invalid .pptx: missing ppt/presentation.xml");
  }

  const presentation = doc["p:presentation"] as XmlNode;
  const sldSz = child(presentation, "p:sldSz");
  const cx = Number(attr(sldSz, "cx") ?? "12192000");
  const cy = Number(attr(sldSz, "cy") ?? "6858000");

  const rels = await readRels(zip, PRESENTATION_PATH);

  const sldIdLst = child(presentation, "p:sldIdLst");
  const sldIds = asArray(sldIdLst?.["p:sldId"] as XmlNode | XmlNode[] | undefined);

  const slidePaths: string[] = [];
  for (const sldId of sldIds) {
    const rId = attr(sldId, "r:id");
    if (!rId) continue;
    const target = rels.get(rId);
    if (target) slidePaths.push(target);
  }

  return {
    slideWidthPx: emuToPx(cx),
    slideHeightPx: emuToPx(cy),
    slidePaths,
  };
}
