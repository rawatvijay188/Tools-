// Contract between the server-side PPTX parser (lib/pptx-parser) and the
// client-side player (components/SlidePlayer.tsx and friends).

export type EntranceEffect =
  | "appear"
  | "fade"
  | "flyIn"
  | "wipe"
  | "circle"
  | "diamond"
  | "plus"
  | "blinds"
  | "checkerboard"
  | "wheel"
  | "box"
  | "strips"
  | "dissolve"
  | "zoom"
  | "spin";

export type EffectDirection =
  | "left"
  | "right"
  | "top"
  | "bottom"
  | "topLeft"
  | "topRight"
  | "bottomLeft"
  | "bottomRight"
  | null;

export interface TextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  size?: number; // points
  color?: string; // #rrggbb
  fontFamily?: string;
}

export interface Paragraph {
  index: number;
  runs: TextRun[];
  align?: "left" | "center" | "right" | "justify";
  bullet?: boolean;
  initiallyHidden?: boolean;
}

export interface BaseShape {
  id: string;
  name?: string;
  x: number; // px
  y: number; // px
  width: number; // px
  height: number; // px
  rotation?: number; // degrees
  initiallyHidden?: boolean;
}

export interface TextShape extends BaseShape {
  type: "text";
  paragraphs: Paragraph[];
}

export interface ImageShape extends BaseShape {
  type: "image";
  src: string; // data: URI
}

export interface PlaceholderShape extends BaseShape {
  type: "placeholder";
  label: string; // e.g. "Table", "Chart", "SmartArt"
}

export type Shape = TextShape | ImageShape | PlaceholderShape;

export interface SlideBackground {
  type: "solid" | "none";
  color?: string;
}

export interface ClickTarget {
  shapeId: string;
  paragraphIndex?: number;
  effect: EntranceEffect;
  direction: EffectDirection;
  durationMs: number;
  delayMs: number;
}

export interface ClickStep {
  stepIndex: number;
  targets: ClickTarget[];
}

export interface Slide {
  slideId: string;
  background: SlideBackground;
  shapes: Shape[];
  clickSequence: ClickStep[];
}

export interface Manifest {
  fileName: string;
  slideWidthPx: number;
  slideHeightPx: number;
  slides: Slide[];
}
