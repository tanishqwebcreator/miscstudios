export interface SignaturePoint {
  x: number;
  y: number;
  t?: number;
  p?: number;
}

export type PenStyle = 'fountain' | 'ballpoint' | 'marker';

export const SIGNATURE_VIEWBOX = {
  width: 480,
  height: 180,
} as const;

/**
 * Hand-crafted calligraphic strokes spelling "tanishq" only,
 * designed on a 480x180 coordinate space with natural slanted rhythm
 * and fountain-pen pressure variation (`p`).
 */
export const TANISHQ_STROKES: SignaturePoint[][] = [
  // Stroke 1: Initial stylized "t" stem with sweeping lower curve into connector
  [
    { x: 96, y: 34, p: 0.55 },
    { x: 93, y: 54, p: 0.85 },
    { x: 89, y: 80, p: 0.95 },
    { x: 85, y: 108, p: 0.9 },
    { x: 85, y: 124, p: 0.72 },
    { x: 93, y: 129, p: 0.58 },
    { x: 110, y: 118, p: 0.48 },
    { x: 126, y: 103, p: 0.45 },
  ],
  // Stroke 2: Expressive top crossbar of "t"
  [
    { x: 58, y: 60, p: 0.45 },
    { x: 80, y: 55, p: 0.78 },
    { x: 110, y: 50, p: 0.85 },
    { x: 138, y: 46, p: 0.52 },
  ],
  // Stroke 3: Flowing cursive "a n i s h q" body + final flourish tail
  [
    // "a" oval + downstroke
    { x: 152, y: 95, p: 0.5 },
    { x: 140, y: 91, p: 0.72 },
    { x: 126, y: 98, p: 0.85 },
    { x: 122, y: 115, p: 0.88 },
    { x: 132, y: 125, p: 0.7 },
    { x: 146, y: 114, p: 0.55 },
    { x: 154, y: 96, p: 0.65 },
    { x: 151, y: 118, p: 0.82 },
    { x: 160, y: 125, p: 0.6 },
    // connector into "n"
    { x: 174, y: 110, p: 0.48 },
    { x: 184, y: 95, p: 0.65 },
    { x: 180, y: 122, p: 0.86 },
    { x: 186, y: 104, p: 0.55 },
    { x: 199, y: 94, p: 0.74 },
    { x: 205, y: 104, p: 0.85 },
    { x: 204, y: 122, p: 0.82 },
    { x: 215, y: 123, p: 0.56 },
    // connector into "i"
    { x: 229, y: 107, p: 0.48 },
    { x: 237, y: 94, p: 0.65 },
    { x: 233, y: 119, p: 0.84 },
    { x: 243, y: 123, p: 0.58 },
    // connector into "s"
    { x: 258, y: 106, p: 0.52 },
    { x: 268, y: 94, p: 0.68 },
    { x: 258, y: 101, p: 0.74 },
    { x: 274, y: 114, p: 0.86 },
    { x: 268, y: 125, p: 0.76 },
    { x: 254, y: 121, p: 0.52 },
    // ascender loop into "h"
    { x: 278, y: 104, p: 0.45 },
    { x: 294, y: 74, p: 0.58 },
    { x: 304, y: 44, p: 0.7 },
    { x: 296, y: 40, p: 0.56 },
    { x: 290, y: 64, p: 0.82 },
    { x: 285, y: 100, p: 0.9 },
    { x: 283, y: 123, p: 0.85 },
    { x: 292, y: 104, p: 0.55 },
    { x: 306, y: 93, p: 0.74 },
    { x: 313, y: 104, p: 0.84 },
    { x: 312, y: 122, p: 0.76 },
    { x: 325, y: 120, p: 0.52 },
    // "q" closed oval + crisp descender + flourish tail
    { x: 344, y: 92, p: 0.68 },
    { x: 329, y: 99, p: 0.84 },
    { x: 328, y: 117, p: 0.86 },
    { x: 339, y: 123, p: 0.72 },
    { x: 353, y: 109, p: 0.58 },
    { x: 355, y: 94, p: 0.72 },
    { x: 350, y: 122, p: 0.88 },
    { x: 346, y: 148, p: 0.92 },
    { x: 345, y: 155, p: 0.76 },
    { x: 357, y: 141, p: 0.54 },
    { x: 378, y: 128, p: 0.44 },
    { x: 408, y: 121, p: 0.35 },
  ],
  // Stroke 4: Dot above "i"
  [
    { x: 239, y: 72, p: 0.72 },
    { x: 243, y: 74, p: 0.82 },
  ],
];

export function pointsToSmoothSvgPath(points: SignaturePoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const pt = points[0];
    return `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)} l 0.5 0.5`;
  }
  if (points.length === 2) {
    const [a, b] = points;
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} L ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  }

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    d += ` Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

export function estimateStrokeLength(points: SignaturePoint[]): number {
  if (points.length < 2) return 2;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    total += Math.hypot(dx, dy);
  }
  return Math.max(total, 2);
}

export function getPenBaseWidth(pen: PenStyle, thickness = 1): number {
  const safeThickness = Math.max(0.25, thickness);
  if (pen === 'ballpoint') return 2.1 * safeThickness;
  if (pen === 'marker') return 5.2 * safeThickness;
  return 3.1 * safeThickness;
}

export function buildSignatureSvgMarkup({
  strokes,
  pen = 'fountain',
  thickness = 1,
  inkColor = '#161412',
  width = SIGNATURE_VIEWBOX.width,
  height = SIGNATURE_VIEWBOX.height,
}: {
  strokes: SignaturePoint[][];
  pen?: PenStyle;
  thickness?: number;
  inkColor?: string;
  width?: number;
  height?: number;
}): string {
  const strokeWidth = getPenBaseWidth(pen, thickness);
  const paths = strokes
    .map((stroke) => pointsToSmoothSvgPath(stroke))
    .filter(Boolean)
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${inkColor}" stroke-width="${strokeWidth.toFixed(
          2,
        )}" stroke-linecap="round" stroke-linejoin="round" />`,
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${paths}</svg>`;
}
