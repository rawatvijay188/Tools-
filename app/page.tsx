"use client";

import { useState } from "react";
import type { Manifest } from "@/types/manifest";
import UploadForm from "@/components/UploadForm";
import SlidePlayer from "@/components/SlidePlayer";

export default function Home() {
  const [manifest, setManifest] = useState<Manifest | null>(null);

  if (manifest) {
    return <SlidePlayer manifest={manifest} onRestart={() => setManifest(null)} />;
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 px-6 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900 mb-2">PPTX Animation Player</h1>
      <p className="text-zinc-500 mb-10 text-center max-w-md">
        Upload a .pptx file and click through it like presenter view &mdash; each click reveals the next
        animated line or object, using the animations already built into the file.
      </p>
      <UploadForm onUploaded={setManifest} />
    </div>
  );
}
