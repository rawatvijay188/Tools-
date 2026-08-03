import type { ClickTarget, ImageShape as ImageShapeType } from "@/types/manifest";
import { computeRevealState, shapeKey } from "@/lib/player/state";

interface Props {
  shape: ImageShapeType;
  revealedKeys: Set<string>;
  justRevealedKeys: Set<string>;
  targetMap: Map<string, ClickTarget>;
}

export default function ImageShape({ shape, revealedKeys, justRevealedKeys, targetMap }: Props) {
  const state = computeRevealState(shapeKey(shape.id), shape.initiallyHidden, revealedKeys, justRevealedKeys, targetMap);
  if (state.hidden) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- images are arbitrary base64 data URIs extracted from the uploaded .pptx
    <img
      src={shape.src}
      alt={shape.name ?? "Slide image"}
      className={state.className ?? undefined}
      style={{
        position: "absolute",
        left: shape.x,
        top: shape.y,
        width: shape.width,
        height: shape.height,
        transform: shape.rotation ? `rotate(${shape.rotation}deg)` : undefined,
        objectFit: "contain",
        animationDuration: state.className ? `${state.durationMs}ms` : undefined,
        animationDelay: state.className ? `${state.delayMs}ms` : undefined,
      }}
    />
  );
}
