import { loadPptx, readXml } from "./zip";
import { readPresentation } from "./presentation";
import { readTheme } from "./theme";
import { readSlide, getSlideTimingNode } from "./slide";
import { buildClickSequence } from "./timing";
import { readRels } from "./rels";
import type { Manifest, Slide } from "@/types/manifest";

function applyInitiallyHidden(slide: Slide): void {
  for (const step of slide.clickSequence) {
    for (const target of step.targets) {
      const shape = slide.shapes.find((s) => s.id === target.shapeId);
      if (!shape) continue;

      if (target.paragraphIndex !== undefined && shape.type === "text") {
        const paragraph = shape.paragraphs.find((p) => p.index === target.paragraphIndex);
        if (paragraph) paragraph.initiallyHidden = true;
      } else {
        shape.initiallyHidden = true;
      }
    }
  }
}

export async function parsePptx(buffer: Buffer | ArrayBuffer, fileName: string): Promise<Manifest> {
  const zip = await loadPptx(buffer);

  const presentationInfo = await readPresentation(zip);

  const presentationRels = await readRels(zip, "ppt/presentation.xml");
  // Fall back to the conventional theme path if a slide master's own rels
  // aren't consulted (v1 skips full layout/master inheritance - see scope limits).
  const themeCandidate = [...presentationRels.values()].find((p) => p.startsWith("ppt/theme/"));
  const theme = await readTheme(zip, themeCandidate ?? "ppt/theme/theme1.xml");

  const slides: Slide[] = [];
  for (let i = 0; i < presentationInfo.slidePaths.length; i++) {
    const slidePath = presentationInfo.slidePaths[i];
    const { background, shapes } = await readSlide(zip, slidePath, theme);

    const slideDoc = await readXml(zip, slidePath);
    const timingNode = getSlideTimingNode(slideDoc);
    const clickSequence = buildClickSequence(timingNode);

    const slide: Slide = {
      slideId: `slide${i + 1}`,
      background,
      shapes,
      clickSequence,
    };
    applyInitiallyHidden(slide);
    slides.push(slide);
  }

  return {
    fileName,
    slideWidthPx: presentationInfo.slideWidthPx,
    slideHeightPx: presentationInfo.slideHeightPx,
    slides,
  };
}
