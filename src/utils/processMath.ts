export const DIAL_SPREAD_SVH = 62;
export const DIAL_MAX_BLUR = 12;

export function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

export function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export function computeStepVisuals(stepIndex: number, progressStep: number) {
  const d = stepIndex - progressStep;
  const dist = Math.min(Math.abs(d), 1);
  const soft = Math.max(0, dist - 0.18) / 0.82;
  return {
    offsetSvh: d * DIAL_SPREAD_SVH,
    blurPx: soft > 0.005 ? soft * DIAL_MAX_BLUR : 0,
    opacity: 1 - dist * 0.97,
    hidden: Math.abs(d) > 1.4,
  };
}

export function computeIdleSnapTarget(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
  scrollY: number,
  lastIndex: number,
  snapRange = 0.3
): number | null {
  const total = rectHeight - viewportHeight;
  if (total <= 0 || rectTop > 0 || -rectTop > total) return null;
  const p = -rectTop / total;
  const stepPos = p * lastIndex;
  const off = Math.round(stepPos) - stepPos;
  if (Math.abs(off) < 0.01 || Math.abs(off) > snapRange) return null;
  return scrollY + (off / lastIndex) * total;
}
