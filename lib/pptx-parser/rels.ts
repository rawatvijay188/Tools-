import type JSZip from "jszip";
import { readXml, resolvePath } from "./zip";
import { asArray, attr, type XmlNode } from "./xml-helpers";

export type RelsMap = Map<string, string>; // rId -> resolved target path

export async function readRels(zip: JSZip, partPath: string): Promise<RelsMap> {
  const parts = partPath.split("/");
  const fileName = parts.pop()!;
  const relsPath = [...parts, "_rels", `${fileName}.rels`].join("/");

  const map: RelsMap = new Map();
  const doc = await readXml(zip, relsPath);
  if (!doc) return map;

  const relationships = doc["Relationships"] as XmlNode | undefined;
  const rels = asArray(relationships?.["Relationship"] as XmlNode | XmlNode[] | undefined);
  for (const rel of rels) {
    const id = attr(rel, "Id");
    const target = attr(rel, "Target");
    const targetMode = attr(rel, "TargetMode");
    if (!id || !target) continue;
    if (targetMode === "External") {
      map.set(id, target); // leave external URLs as-is
    } else {
      map.set(id, resolvePath(partPath, target));
    }
  }
  return map;
}
