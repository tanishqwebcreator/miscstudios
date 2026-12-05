export interface GlassRevealOptions {
  logo?: string;
  onDone?: () => void;
  time?: number;
  tileSize?: number;
  logoScale?: number;
  finalScale?: number;
  logoOffset?: [number, number];
  iconPlate?: boolean;
  keepPlate?: boolean;
  endIcon?: boolean;
  markShare?: number;
  opticalDepth?: number;
  dispersion?: number;
  colorBleed?: number;
  doubleBevel?: number;
  bevelWidth?: number;
  corner?: number;
  cornerPull?: number;
  cornerWidth?: number;
  cornerFocus?: number;
  edgeSmear?: number;
  stretch?: number;
  tilt?: number;
  bulge?: number;
  specular?: number;
  halo?: number;
  shadow?: number;
  ripple?: number;
  bounce?: number;
  response?: number;
  startSize?: number;
  startZoom?: number;
  glide?: number;
  present?: number;
  drift?: number;
  swell?: number;
  focus?: number;
  sheen?: number;
  lightTurn?: number;
  background?: string;
  plateColor?: string;
  logoColor?: string;
}

export const GLASS_DEFAULTS = {
  tileSize: 320,
  logoScale: 0.76,
  finalScale: 0.7,
  logoOffset: [0, -0.078] as [number, number],
  iconPlate: true,
  keepPlate: false,
  endIcon: true,
  markShare: 0.704,
  opticalDepth: 0.75,
  dispersion: 0.9,
  colorBleed: 0.45,
  doubleBevel: 1,
  bevelWidth: 0.22,
  corner: 3.6,
  cornerPull: 1.4,
  cornerWidth: 1.2,
  cornerFocus: 0.4,
  edgeSmear: 1.2,
  stretch: 0,
  tilt: 0,
  bulge: 1,
  specular: 1,
  halo: 1,
  shadow: 0,
  ripple: 0.5,
  bounce: 0,
  response: 0.42,
  startSize: 0.2,
  startZoom: 1.6,
  glide: 2.3,
  present: 2.4,
  drift: 0.05,
  swell: 0.5,
  focus: 1,
  sheen: 1,
  lightTurn: 0.9,
  background: '#171411',
  plateColor: '#2430ff',
  logoColor: '#fffdf9',
};

export type GlassParams = typeof GLASS_DEFAULTS;

export const GLASS_TAIL = 1.1;
export const endOfGlass = (P: GlassParams) => P.present + GLASS_TAIL;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const smoother = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.replace(/./g, '$&$&');
  const v = parseInt(h.slice(0, 6), 16) || 0;
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

const luminance = ([r, g, b]: [number, number, number]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function spring(t: number, response: number, damping: number): number {
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response;
  if (damping >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - damping * damping);
  return (
    1 -
    Math.exp(-damping * w * t) *
      (Math.cos(wd * t) + ((damping * w) / wd) * Math.sin(wd * t))
  );
}

export function timeToReach(level: number, response: number, damping: number): number {
  let lo = 0;
  let hi = 3;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (spring(mid, response, damping) < level) lo = mid;
    else hi = mid;
  }
  return hi;
}

export function glassFrameAt(T: number, P: GlassParams) {
  const tx = P.present;
  const keep = P.keepPlate ? 1 : 0;
  const damping = 1 - P.bounce;
  const grow = spring(T + 0.01, P.response, damping);
  const tl = timeToReach(0.85, P.response, damping) - 0.01;
  const tm = timeToReach(0.92, P.response, damping) - 0.01;
  const morph = spring(T - tm, 0.4, 1);
  const drop = 1 - smooth(0.05, 1, morph);
  const appear = smooth(0, 0.08, T);
  const drift = P.drift * spring(T - 0.3, 2.2, 1);
  const zoomIn = 0.25 * spring(T, 0.7, 1) + 0.75 * smoother(0, P.glide, T);
  const settle = spring(T - 0.5, 2.4, 1);
  const exit = spring(T - tx, 0.95, 1);
  const release = spring(T - tx - 0.05, 0.65, 1);
  const dome = 0.15 * P.bulge * (1 - smooth(0.4, 0.95, grow));
  const view =
    (1 + (P.startZoom - 1) * (1 - zoomIn)) *
    (1 - 0.045 * settle) *
    mix(1, P.finalScale, exit);
  const bandW = mix(P.bevelWidth, Math.max(P.bevelWidth, 0.4), drop);
  const plateScale =
    mix(P.startSize, 1, grow) *
    (1 + drift) *
    (1 + 0.14 * release * (1 - keep)) *
    (1 - keep * 0.03 * release);
  const bg = hexToRgb(P.background);

  return {
    uPlateScale: plateScale,
    uShapeN: mix(2, P.corner, morph),
    uCornerN: P.corner,
    uOptics: 1 - smooth(0.55, 1, release),
    uPlateAlpha: keep ? appear : appear * (1 - smooth(0.45, 1, release)),
    uLogoHalf: P.logoScale * view,
    uLogoOff: [P.logoOffset[0] * view, P.logoOffset[1] * view] as [number, number],
    uKeep: keep,
    uIconScale: P.endIcon ? (P.logoScale * view) / P.markShare : 0,
    uSheen: P.sheen,
    uSweep: mix(-1.6, 1.6, smoother(0.9, tx - 0.1, T)),
    uLightAng: P.lightTurn * smoother(0.4, tx + 0.4, T),
    uBold: P.swell * 0.03 * (1 - zoomIn),
    uBlur: P.focus * 0.05 * (1 - smooth(0.3, 0.95, grow)),
    uFrost: P.focus * (1 - smooth(0.5, 0.95, grow)),
    uPinch: 0.38 * P.stretch * smooth(0.1, 0.9, morph) * smooth(0.75, 0.97, zoomIn),
    uTilt: P.tilt,
    uDome: dome,
    uDrop: drop,
    uRim: 1 + 0.8 * drop,
    uHalo: P.halo * (0.5 + 0.5 * drop) * (1 - keep * release),
    uShadow: Math.max(
      P.shadow * smooth(0.45, 0.8, grow) * (1 - smooth(0, 0.6, morph)),
      0.8 * P.shadow * keep * release
    ),
    uGhost: smooth(0, 0.03, T) * (1 - smooth(0.04, 0.08, T)),
    uRipR: 1 + 0.9 * Math.max(0, T - tl),
    uRipA: P.ripple * smooth(tl, tl + 0.06, T) * Math.exp(-Math.max(0, T - tl) / 0.6),
    uBare: (1 - keep) * smooth(tx - 0.25, tx, T),
    uReach: bandW * plateScale,
    uCornerPull: P.cornerPull,
    uStreak: P.edgeSmear,
    uWiden: P.cornerWidth,
    uSlab: 0.3 * P.opticalDepth,
    uEtaSpread: 0.06,
    uFocus: P.cornerFocus,
    uFocusK: 1.0,
    uFocusSplit: 0.056 * P.colorBleed,
    uRimLine: 0.09,
    uCornerOn: smooth(0.35, 1, morph),
    uGlow: 0.012 * P.colorBleed,
    uFaceDisp: 0.012 * P.dispersion,
    uVivid: 0.85,
    uDissolve: release,
    uDisp: P.dispersion,
    uDouble: P.doubleBevel,
    uBevelW: bandW * (1 - release),
    uSpec: P.specular,
    uIconPlate: P.iconPlate ? 1 : 0,
    uUseColor: 0,
    uLightScene: luminance(bg) > 0.5 ? 1 : 0,
    uLightGlass: luminance(P.iconPlate ? hexToRgb(P.plateColor) : bg) > 0.5 ? 1 : 0,
    uBg: bg,
    uPlateCol: hexToRgb(P.plateColor),
    uLogoCol: hexToRgb(P.logoColor),
  };
}
