import type { ClickTarget, TextShape as TextShapeType } from "@/types/manifest";
import { computeRevealState, paragraphKey, shapeKey } from "@/lib/player/state";

interface Props {
  shape: TextShapeType;
  revealedKeys: Set<string>;
  justRevealedKeys: Set<string>;
  targetMap: Map<string, ClickTarget>;
}

export default function TextShape({ shape, revealedKeys, justRevealedKeys, targetMap }: Props) {
  const shapeState = computeRevealState(shapeKey(shape.id), shape.initiallyHidden, revealedKeys, justRevealedKeys, targetMap);
  if (shapeState.hidden) return null;

  return (
    <div
      className={shapeState.className ?? undefined}
      style={{
        position: "absolute",
        left: shape.x,
        top: shape.y,
        width: shape.width,
        height: shape.height,
        transform: shape.rotation ? `rotate(${shape.rotation}deg)` : undefined,
        animationDuration: shapeState.className ? `${shapeState.durationMs}ms` : undefined,
        animationDelay: shapeState.className ? `${shapeState.delayMs}ms` : undefined,
      }}
    >
      {shape.paragraphs.map((paragraph) => {
        const pState = computeRevealState(
          paragraphKey(shape.id, paragraph.index),
          paragraph.initiallyHidden,
          revealedKeys,
          justRevealedKeys,
          targetMap,
        );
        if (pState.hidden) return null;

        return (
          <div
            key={paragraph.index}
            className={pState.className ?? undefined}
            style={{
              textAlign: paragraph.align,
              animationDuration: pState.className ? `${pState.durationMs}ms` : undefined,
              animationDelay: pState.className ? `${pState.delayMs}ms` : undefined,
            }}
          >
            {paragraph.bullet && <span style={{ marginRight: "0.4em" }}>&bull;</span>}
            {paragraph.runs.map((run, i) => (
              <span
                key={i}
                style={{
                  fontWeight: run.bold ? 700 : undefined,
                  fontStyle: run.italic ? "italic" : undefined,
                  textDecoration: run.underline ? "underline" : undefined,
                  fontSize: run.size ? `${run.size}pt` : undefined,
                  color: run.color,
                  fontFamily: run.fontFamily,
                  whiteSpace: "pre-wrap",
                }}
              >
                {run.text}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
