import type { Manifest } from "@/types/manifest";
import Slide from "./Slide";
import { buildTargetMap, cumulativeRevealedKeys } from "@/lib/player/state";

interface Props {
  manifest: Manifest;
  currentSlideIndex: number;
  onSelect: (index: number) => void;
}

const THUMB_WIDTH = 160;
const EMPTY_KEYS = new Set<string>();

export default function ThumbnailSidebar({ manifest, currentSlideIndex, onSelect }: Props) {
  const scale = THUMB_WIDTH / manifest.slideWidthPx;
  const thumbHeight = manifest.slideHeightPx * scale;

  return (
    <div className="flex flex-col gap-3 overflow-y-auto p-3 border-r border-gray-200 bg-gray-50" style={{ width: THUMB_WIDTH + 24 }}>
      {manifest.slides.map((slide, index) => {
        const targetMap = buildTargetMap(slide);
        const revealedKeys = cumulativeRevealedKeys(slide, slide.clickSequence.length - 1);
        return (
          <button
            key={slide.slideId}
            onClick={() => onSelect(index)}
            className={`rounded-md overflow-hidden border-2 transition-colors ${
              index === currentSlideIndex ? "border-blue-500" : "border-transparent hover:border-gray-300"
            }`}
            style={{ width: THUMB_WIDTH, height: thumbHeight, flexShrink: 0 }}
          >
            <div style={{ width: manifest.slideWidthPx, height: manifest.slideHeightPx, transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <Slide
                slide={slide}
                slideWidthPx={manifest.slideWidthPx}
                slideHeightPx={manifest.slideHeightPx}
                revealedKeys={revealedKeys}
                justRevealedKeys={EMPTY_KEYS}
                targetMap={targetMap}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
