import type { ClickTarget, Slide as SlideType } from "@/types/manifest";
import TextShape from "./TextShape";
import ImageShape from "./ImageShape";
import PlaceholderShape from "./PlaceholderShape";

interface Props {
  slide: SlideType;
  slideWidthPx: number;
  slideHeightPx: number;
  revealedKeys: Set<string>;
  justRevealedKeys: Set<string>;
  targetMap: Map<string, ClickTarget>;
}

export default function Slide({ slide, slideWidthPx, slideHeightPx, revealedKeys, justRevealedKeys, targetMap }: Props) {
  return (
    <div
      style={{
        position: "relative",
        width: slideWidthPx,
        height: slideHeightPx,
        background: slide.background.type === "solid" ? slide.background.color : "#ffffff",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {slide.shapes.map((shape) => {
        const props = { revealedKeys, justRevealedKeys, targetMap };
        if (shape.type === "text") return <TextShape key={shape.id} shape={shape} {...props} />;
        if (shape.type === "image") return <ImageShape key={shape.id} shape={shape} {...props} />;
        return <PlaceholderShape key={shape.id} shape={shape} {...props} />;
      })}
    </div>
  );
}
