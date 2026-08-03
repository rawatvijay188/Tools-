import { NextRequest, NextResponse } from "next/server";
import { parsePptx } from "@/lib/pptx-parser";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  if (!file.name.toLowerCase().endsWith(".pptx")) {
    return NextResponse.json({ error: "Only .pptx files are supported." }, { status: 400 });
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const manifest = await parsePptx(Buffer.from(arrayBuffer), file.name);
    return NextResponse.json(manifest);
  } catch (err) {
    console.error("Failed to parse .pptx:", err);
    const message = err instanceof Error ? err.message : "Unknown error while parsing the file.";
    return NextResponse.json({ error: `Failed to parse .pptx: ${message}` }, { status: 422 });
  }
}
