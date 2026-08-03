// Small helpers for working with fast-xml-parser's output, where a repeated
// child element may come back as a single object or an array depending on
// how many siblings were present.

export type XmlNode = Record<string, unknown>;

export function asArray<T = XmlNode>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

export function attr(node: XmlNode | undefined, name: string): string | undefined {
  if (!node) return undefined;
  const v = node[`@_${name}`];
  return v === undefined || v === null ? undefined : String(v);
}

export function child(node: XmlNode | undefined, tag: string): XmlNode | undefined {
  if (!node) return undefined;
  const v = node[tag];
  if (Array.isArray(v)) return v[0] as XmlNode;
  return v as XmlNode | undefined;
}

export function text(node: XmlNode | undefined): string {
  if (!node) return "";
  const v = (node as Record<string, unknown>)["#text"];
  if (typeof v === "string") return v;
  if (typeof node === "string") return node;
  return "";
}
