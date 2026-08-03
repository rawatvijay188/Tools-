import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import type { XmlNode } from "./xml-helpers";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: false,
  allowBooleanAttributes: true,
  trimValues: true,
  textNodeName: "#text",
});

export async function loadPptx(buffer: Buffer | ArrayBuffer): Promise<JSZip> {
  return JSZip.loadAsync(buffer);
}

export async function readXml(zip: JSZip, path: string): Promise<XmlNode | undefined> {
  const file = zip.file(path);
  if (!file) return undefined;
  const xmlText = await file.async("text");
  return parser.parse(xmlText) as XmlNode;
}

export async function readBase64(zip: JSZip, path: string): Promise<string | undefined> {
  const file = zip.file(path);
  if (!file) return undefined;
  return file.async("base64");
}

const EXT_TO_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  bmp: "image/bmp",
  svg: "image/svg+xml",
  emf: "image/x-emf",
  wmf: "image/x-wmf",
  tif: "image/tiff",
  tiff: "image/tiff",
};

export function mimeForPath(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TO_MIME[ext] ?? "application/octet-stream";
}

export function resolvePath(basePath: string, target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const baseParts = basePath.split("/");
  baseParts.pop(); // drop filename
  const targetParts = target.split("/");
  for (const part of targetParts) {
    if (part === ".") continue;
    if (part === "..") baseParts.pop();
    else baseParts.push(part);
  }
  return baseParts.join("/");
}
