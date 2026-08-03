"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Manifest } from "@/types/manifest";
import Slide from "./Slide";
import ThumbnailSidebar from "./ThumbnailSidebar";
import { buildTargetMap, cumulativeRevealedKeys, stepDeltaKeys } from "@/lib/player/state";

interface Props {
  manifest: Manifest;
  onRestart: () => void;
}

export default function SlidePlayer({ manifest, onRestart }: Props) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(-1);
  const [justRevealedKeys, setJustRevealedKeys] = useState<Set<string>>(new Set());
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const slide = manifest.slides[slideIndex];
  const targetMap = useMemo(() => buildTargetMap(slide), [slide]);
  const revealedKeys = useMemo(() => cumulativeRevealedKeys(slide, stepIndex), [slide, stepIndex]);

  const isLastSlide = slideIndex === manifest.slides.length - 1;
  const isLastStep = stepIndex >= slide.clickSequence.length - 1;

  function goNext() {
    if (!isLastStep) {
      const newStepIndex = stepIndex + 1;
      setJustRevealedKeys(stepDeltaKeys(slide, newStepIndex));
      setStepIndex(newStepIndex);
      return;
    }
    if (!isLastSlide) {
      setSlideIndex(slideIndex + 1);
      setStepIndex(-1);
      setJustRevealedKeys(new Set());
    }
  }

  function goPrev() {
    if (stepIndex > -1) {
      setStepIndex(stepIndex - 1);
      setJustRevealedKeys(new Set());
      return;
    }
    if (slideIndex > 0) {
      const prevSlide = manifest.slides[slideIndex - 1];
      setSlideIndex(slideIndex - 1);
      setStepIndex(prevSlide.clickSequence.length - 1);
      setJustRevealedKeys(new Set());
    }
  }

  function jumpToSlide(index: number) {
    setSlideIndex(index);
    setStepIndex(-1);
    setJustRevealedKeys(new Set());
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      const availableWidth = container.clientWidth;
      const availableHeight = container.clientHeight;
      const widthScale = availableWidth / manifest.slideWidthPx;
      const heightScale = availableHeight / manifest.slideHeightPx;
      setScale(Math.min(widthScale, heightScale, 1));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [manifest.slideWidthPx, manifest.slideHeightPx]);

  return (
    <div className="flex h-screen w-screen bg-gray-100">
      <ThumbnailSidebar manifest={manifest} currentSlideIndex={slideIndex} onSelect={jumpToSlide} />

      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-white">
          <button onClick={onRestart} className="text-sm text-gray-500 hover:text-gray-700">
            &larr; Upload another file
          </button>
          <span className="text-sm text-gray-600">
            Slide {slideIndex + 1} of {manifest.slides.length}
            {slide.clickSequence.length > 0 && ` · step ${stepIndex + 1} of ${slide.clickSequence.length}`}
          </span>
        </div>

        <div ref={containerRef} className="flex-1 flex items-center justify-center overflow-hidden p-6">
          <div
            style={{
              width: manifest.slideWidthPx * scale,
              height: manifest.slideHeightPx * scale,
            }}
          >
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <Slide
                slide={slide}
                slideWidthPx={manifest.slideWidthPx}
                slideHeightPx={manifest.slideHeightPx}
                revealedKeys={revealedKeys}
                justRevealedKeys={justRevealedKeys}
                targetMap={targetMap}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 px-4 py-3 border-t border-gray-200 bg-white">
          <button
            data-testid="prev-button"
            onClick={goPrev}
            disabled={slideIndex === 0 && stepIndex === -1}
            className="px-4 py-2 rounded-md border border-gray-300 text-sm disabled:opacity-40 hover:bg-gray-50"
          >
            &larr; Prev
          </button>
          <button
            data-testid="next-button"
            onClick={goNext}
            disabled={isLastSlide && isLastStep}
            className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm disabled:opacity-40 hover:bg-blue-700"
          >
            Next &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
