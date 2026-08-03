// EMUs (English Metric Units) are OOXML's native length unit: 914400 per inch, 96px per inch.
const EMU_PER_PX = 9525;

export function emuToPx(emu: number): number {
  return emu / EMU_PER_PX;
}

// Font sizes in a:rPr@sz are in hundredths of a point.
export function centipointsToPt(centipoints: number): number {
  return centipoints / 100;
}
