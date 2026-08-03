import type { ClickTarget, PlaceholderShape as PlaceholderShapeType } from "@/types/manifest";
import { computeRevealState, shapeKey } from "@/lib/player/state";

interface Props {
  shape: PlaceholderShapeType;
  revealedKeys: Set<string>;
  justRevealedKeys: Set<string>;
  targetMap: Map<string, ClickTarget>;
}

export default function PlaceholderShape({ shape, revealedKeys, justRevealedKeys, targetMap }: Props) {
  const state = computeRevealState(shapeKey(shape.id), shape.initiallyHidden, revealedKeys, justRevealedKeys, targetMap);
  if (state.hidden) return null;

  return (
    <div
      className={state.className ?? undefined}
      style={{
        position: "absolute",
        left: shape.x,
        top: shape.y,
        width: shape.width,
        height: shape.height,
        border: "1px dashed #9ca3af",
        borderRadius: 4,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#6b7280",
        fontSize: 13,
        background: "#f3f4f6",
        animationDuration: state.className ? `${state.durationMs}ms` : undefined,
        animationDelay: state.className ? `${state.delayMs}ms` : undefined,
      }}
    >
      {shape.label} (not fully supported)
    </div>
  );
}
