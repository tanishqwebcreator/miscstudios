export const nexoraDots = {
  GAP: 4,
  DOT: 2,
  REACH: 175,
  PUSH: 6500,
  color(el: HTMLElement) {
    return (
      getComputedStyle(el).getPropertyValue('--dot-color').trim() ||
      getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() ||
      '#003af9'
    );
  },
  get reduced() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  },
};

export interface ParticleFieldOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  src?: string;
  source?: ((ctx: CanvasRenderingContext2D, w: number, h: number) => void) | null;
  gap?: number;
  dot?: number;
  align?: 'center' | 'right';
  inset?: number | ((w: number, h: number) => number);
  mode?: 'threshold' | 'halftone';
  threshold?: number;
  minDot?: number;
  maxDot?: number;
  black?: number;
  white?: number;
  gamma?: number;
  cut?: number;
  square?: boolean;
  fill?: ((w: number, h: number) => number) | null;
  place?: ((w: number, h: number) => { size: number; x: number; y: number } | null) | null;
  spring?: number;
  friction?: number;
  assemble?: null | 'view' | Promise<DOMRect | null | void>;
}

export function initParticles(options: ParticleFieldOptions) {
  const o = {
    src: '/assets/aistudio/036773da-76da-4004-ae0e-3b95ce37dcbf_929eb5f4.png',
    source: null as ((ctx: CanvasRenderingContext2D, w: number, h: number) => void) | null,
    gap: nexoraDots.GAP,
    dot: nexoraDots.DOT,
    align: 'center' as 'center' | 'right',
    inset: 0 as number | ((w: number, h: number) => number),
    mode: 'threshold' as 'threshold' | 'halftone',
    threshold: 0.55,
    minDot: 0.5,
    maxDot: 3.1,
    black: 0,
    white: 1,
    gamma: 1,
    cut: 0.06,
    square: false,
    fill: null as ((w: number, h: number) => number) | null,
    place: null as ((w: number, h: number) => { size: number; x: number; y: number } | null) | null,
    spring: 0.02,
    friction: 0.93,
    assemble: null as null | 'view' | Promise<DOMRect | null | void>,
    ...options,
  };

  const { canvas, container: host } = o;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const reduced = nexoraDots.reduced;
  const REACH = nexoraDots.REACH;
  const PUSH = nexoraDots.PUSH;

  let n = 0;
  let hx = new Float32Array(0);
  let hy = new Float32Array(0);
  let sx = new Float32Array(0);
  let sy = new Float32Array(0);
  let ox = new Float32Array(0);
  let oy = new Float32Array(0);
  let vx = new Float32Array(0);
  let vy = new Float32Array(0);
  let ds = new Float32Array(0);
  let dl = new Float32Array(0);
  let bx = new Float32Array(0);
  let by = new Float32Array(0);
  let width = 0;
  let height = 0;
  let fieldSize = 0;
  let bounds: { x: number; y: number; w: number; h: number } | null = null;
  let visible = false;
  let running = false;
  let disposed = false;
  let held = !!o.assemble && !reduced;
  let formAt = -1;
  let formFrom: DOMRect | null = null;
  const FORM = 1500;
  const STAGGER = 650;
  const pointer = { x: -9999, y: -9999 };
  const image = o.source ? null : new Image();
  let rafId = 0;

  const placeStarts = () => {
    const hr = host.getBoundingClientRect();
    const r = formFrom;
    for (let i = 0; i < n; i++) {
      if (r && bounds) {
        sx[i] = r.left - hr.left + ((hx[i] - bounds.x) / bounds.w) * r.width;
        sy[i] = r.top - hr.top + ((hy[i] - bounds.y) / bounds.h) * r.height;
      } else {
        sx[i] = hx[i] + bx[i] * fieldSize * 0.55;
        sy[i] = hy[i] + by[i] * fieldSize * 0.55;
      }
    }
  };

  const build = () => {
    n = 0;
    if (!canvas.offsetParent && getComputedStyle(canvas).display === 'none') return;

    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let size: number;
    let sizeY: number;
    if (o.source) {
      size = Math.round(width);
      sizeY = Math.round(height);
    } else {
      const placed = o.place ? o.place(width, height) : null;
      size = Math.round(
        placed ? placed.size : o.fill ? o.fill(width, height) : Math.min(height * 1.45, width * 0.95)
      );
      const ratio =
        !o.square && image && image.naturalWidth && image.naturalHeight
          ? image.naturalHeight / image.naturalWidth
          : 1;
      sizeY = Math.round(size * ratio);
    }
    if (size < 40 || sizeY < 10) return;
    fieldSize = Math.max(size, sizeY);

    const off = document.createElement('canvas');
    off.width = size;
    off.height = sizeY;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return;

    if (o.source) {
      o.source(octx, size, sizeY);
    } else if (image) {
      if (o.square && image.naturalWidth && image.naturalHeight) {
        const s = Math.min(image.naturalWidth, image.naturalHeight);
        octx.drawImage(
          image,
          (image.naturalWidth - s) / 2,
          (image.naturalHeight - s) / 2,
          s,
          s,
          0,
          0,
          size,
          size
        );
      } else {
        octx.drawImage(image, 0, 0, size, sizeY);
      }
    }

    let data: Uint8ClampedArray;
    try {
      data = octx.getImageData(0, 0, size, sizeY).data;
    } catch {
      canvas.style.display = 'none';
      return;
    }

    const inset = typeof o.inset === 'function' ? o.inset(width, height) : o.inset;
    const placed = !o.source && o.place ? o.place(width, height) : null;
    const originX = o.source
      ? 0
      : placed
      ? Math.round(placed.x)
      : o.align === 'right'
      ? Math.round(width - size - inset)
      : Math.round((width - size) / 2);
    const originY = o.source
      ? 0
      : placed
      ? Math.round(placed.y)
      : Math.round((height - sizeY) / 2);

    const halftone = o.mode === 'halftone';
    const span = Math.max(0.0001, o.white - o.black);
    const invGamma = 1 / o.gamma;
    const px: number[] = [];
    const py: number[] = [];
    const ps: number[] = [];

    for (let y = 0; y < sizeY; y += o.gap) {
      for (let x = 0; x < size; x += o.gap) {
        const i = (y * size + x) * 4;
        if (data[i + 3] < 128) continue;
        const lum = (data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722) / 255;
        let s: number;
        if (halftone) {
          let t = (lum - o.black) / span;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          if (invGamma !== 1) t = Math.pow(t, invGamma);
          if (t < o.cut) continue;
          s = o.minDot + (o.maxDot - o.minDot) * t;
        } else {
          if (lum < o.threshold) continue;
          s = o.dot;
        }
        px.push(originX + x);
        py.push(originY + y);
        ps.push(s);
      }
    }

    n = px.length;
    hx = Float32Array.from(px);
    hy = Float32Array.from(py);
    ds = Float32Array.from(ps);
    sx = new Float32Array(n);
    sy = new Float32Array(n);
    ox = new Float32Array(n);
    oy = new Float32Array(n);
    vx = new Float32Array(n);
    vy = new Float32Array(n);
    dl = new Float32Array(n);
    bx = new Float32Array(n);
    by = new Float32Array(n);
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.35 + Math.random() * 0.65;
      bx[i] = Math.cos(a) * r;
      by[i] = Math.sin(a) * r;
      dl[i] = Math.random() * STAGGER;
      if (hx[i] < x0) x0 = hx[i];
      if (hx[i] > x1) x1 = hx[i];
      if (hy[i] < y0) y0 = hy[i];
      if (hy[i] > y1) y1 = hy[i];
    }
    bounds = n ? { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) } : null;
    if (formAt >= 0) placeStarts();
  };

  let dotColor = nexoraDots.color(canvas);
  const onThemeChange = () => {
    dotColor = nexoraDots.color(canvas);
    draw(performance.now(), false);
  };
  window.addEventListener('themechange', onThemeChange);

  const easeOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const draw = (now: number, physics: boolean) => {
    ctx.clearRect(0, 0, width, height);
    if (held || !n) return false;
    let busy = false;
    const forming = formAt >= 0;
    const at = forming ? now - formAt : 0;
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      let x = hx[i];
      let y = hy[i];
      if (forming) {
        const t = Math.min(1, Math.max(0, (at - dl[i]) / FORM));
        if (t < 1) {
          busy = true;
          const e = easeOut(t);
          x = sx[i] + (x - sx[i]) * e;
          y = sy[i] + (y - sy[i]) * e;
        }
      }
      if (physics) {
        const dx = x + ox[i] - pointer.x;
        const dy = y + oy[i] - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < REACH * REACH) {
          const force = PUSH / Math.max(d2, 400);
          const d = Math.sqrt(d2) || 1;
          vx[i] += (dx / d) * force;
          vy[i] += (dy / d) * force;
        }
        vx[i] = (vx[i] - ox[i] * o.spring) * o.friction;
        vy[i] = (vy[i] - oy[i] * o.spring) * o.friction;
        ox[i] += vx[i];
        oy[i] += vy[i];
        if (!busy && (vx[i] > 0.02 || vx[i] < -0.02 || vy[i] > 0.02 || vy[i] < -0.02)) {
          busy = true;
        }
      }
      ctx.rect(x + ox[i], y + oy[i], ds[i], ds[i]);
    }
    ctx.fill();
    if (forming && at > FORM + STAGGER) formAt = -1;
    return busy;
  };

  const step = (now: number) => {
    if (!running || disposed) return;
    const busy = draw(now, !reduced);
    if (!visible || !busy) {
      running = false;
      return;
    }
    rafId = requestAnimationFrame(step);
  };

  const wake = () => {
    if (running || reduced || !visible || !n || disposed) return;
    running = true;
    rafId = requestAnimationFrame(step);
  };

  const form = (from?: DOMRect | null | void) => {
    if (!held || disposed) return;
    held = false;
    if (reduced) {
      draw(performance.now(), false);
      return;
    }
    formFrom = from && typeof from === 'object' && 'width' in from && from.width ? from : null;
    formAt = performance.now();
    placeStarts();
    wake();
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    wake();
  };
  const onPointerLeave = () => {
    pointer.x = -9999;
    pointer.y = -9999;
  };
  host.addEventListener('pointermove', onPointerMove);
  host.addEventListener('pointerleave', onPointerLeave);

  let ready = false;
  let viewed = false;
  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (visible && entries[0].intersectionRatio > 0) viewed = true;
        if (visible && ready && o.assemble === 'view') form(null);
        if (visible) wake();
      },
      { threshold: [0, 0.35] }
    );
    io.observe(host);
  } else {
    visible = true;
  }

  let resizeTimer: number | undefined;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (disposed) return;
      build();
      draw(performance.now(), false);
      wake();
    }, 200);
  };
  window.addEventListener('resize', onResize);

  const begin = () => {
    if (disposed) return;
    build();
    ready = true;
    draw(performance.now(), false);
    if (o.assemble === 'view') {
      if (viewed || !('IntersectionObserver' in window)) form(null);
    } else if (o.assemble && typeof (o.assemble as Promise<DOMRect | null | void>).then === 'function') {
      (o.assemble as Promise<DOMRect | null | void>).then(form, () => form(null));
    }
    wake();
  };

  if (o.source) {
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(begin, begin);
  } else if (image) {
    image.addEventListener('load', begin);
    image.src = o.src;
  }

  return {
    rebuild: () => {
      build();
      draw(performance.now(), false);
    },
    form,
    wake,
    destroy() {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(resizeTimer);
      io?.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('themechange', onThemeChange);
    },
  };
}

export function mountSeam(section: HTMLElement) {
  const prev = section.previousElementSibling as HTMLElement | null;
  if (!prev) return () => {};
  const existing = section.querySelector('canvas.seam');
  if (existing) existing.remove();

  const canvas = document.createElement('canvas');
  canvas.className = 'seam';
  canvas.setAttribute('aria-hidden', 'true');
  section.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => canvas.remove();

  const G = nexoraDots.GAP;
  const ph1 = Math.random() * 6.28;
  const ph2 = Math.random() * 6.28;
  const rand = (x: number, y: number) => {
    const v = Math.sin(x * 12.9898 + y * 78.233 + ph1 * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };

  const draw = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = r.width;
    const H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const stops = getComputedStyle(prev).getPropertyValue('--seam-stops').trim();
    if (stops) {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      stops.split(',').forEach((st) => {
        const [c, at] = st.trim().split(/\s+/);
        g.addColorStop(Math.min(1, Math.max(0, parseFloat(at) / 100)), c);
      });
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = getComputedStyle(prev).backgroundColor;
    }
    ctx.fillRect(0, 0, W, G);
    ctx.beginPath();
    for (let y = G; y < H; y += G) {
      for (let x = 0; x < W; x += G) {
        const reach = 0.72 + 0.28 * Math.sin(x * 0.011 + ph1) * Math.sin(x * 0.0043 + ph2);
        const t = y / (H * reach);
        const v = (1 - t) * 1.5 - rand(x, y) * 0.55;
        if (v <= 0) continue;
        const s = v >= 0.85 ? G : v >= 0.45 ? 3 : nexoraDots.DOT;
        ctx.rect(x, y, s, s);
      }
    }
    ctx.fill();
  };

  let resizeTimer: number | undefined;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(draw, 200);
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('themechange', draw);
  draw();

  return () => {
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('themechange', draw);
    canvas.remove();
  };
}

export function mountCursorHalo() {
  if (
    nexoraDots.reduced ||
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) {
    return () => {};
  }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;mix-blend-mode:difference';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  const G = 4;
  const R = 40;
  const LIFE = 750;
  const STEP = 6;
  const MAX = 90;
  const ALPHA = 0.22;
  const rand = (x: number, y: number) => {
    const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

  let dpr = 1;
  let cols = 0,
    rows = 0;
  let field = new Float32Array(0);
  const touched: number[] = [];
  const stamps: Array<{ x: number; y: number; born: number }> = [];
  let last: { x: number; y: number; born?: number } | null = null;
  let running = false;
  let disposed = false;
  let rafId = 0;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    cols = Math.ceil(window.innerWidth / G) + 1;
    rows = Math.ceil(window.innerHeight / G) + 1;
    field = new Float32Array(cols * rows);
  };
  resize();
  window.addEventListener('resize', resize);

  const frame = (now: number) => {
    if (disposed) return;
    while (stamps.length && now - stamps[0].born >= LIFE) stamps.shift();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!stamps.length) {
      running = false;
      return;
    }

    for (const st of stamps) {
      const k = 1 - (now - st.born) / LIFE;
      const r = R * (0.3 + 0.7 * k);
      const s = k * k;
      const c0 = Math.max(0, Math.floor((st.x - r) / G));
      const c1 = Math.min(cols - 1, Math.floor((st.x + r) / G));
      const r0 = Math.max(0, Math.floor((st.y - r) / G));
      const r1 = Math.min(rows - 1, Math.floor((st.y + r) / G));
      for (let cy = r0; cy <= r1; cy++) {
        for (let cx = c0; cx <= c1; cx++) {
          const d = Math.hypot(cx * G + G / 2 - st.x, cy * G + G / 2 - st.y) / r;
          if (d >= 1) continue;
          const v = s * (1 - d);
          const i = cy * cols + cx;
          if (field[i] === 0) touched.push(i);
          if (v > field[i]) field[i] = v;
        }
      }
    }

    ctx.globalAlpha = ALPHA;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (const i of touched) {
      const cx = (i % cols) * G;
      const cy = Math.floor(i / cols) * G;
      const v = field[i] * 1.35 - rand(cx, cy) * 0.6;
      field[i] = 0;
      if (v <= 0) continue;
      const s = v >= 0.7 ? 3 : 2;
      ctx.rect(cx, cy, s, s);
    }
    touched.length = 0;
    ctx.fill();
    rafId = requestAnimationFrame(frame);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const x = e.clientX;
    const y = e.clientY;
    const now = performance.now();
    if (!last) {
      last = { x, y };
      stamps.push({ x, y, born: now });
    } else {
      const dx = x - last.x;
      const dy = y - last.y;
      const dist = Math.hypot(dx, dy);
      const n = Math.floor(dist / STEP);
      for (let s = 1; s <= n; s++) {
        const f = (s * STEP) / dist;
        stamps.push({ x: last.x + dx * f, y: last.y + dy * f, born: now });
      }
      if (n) last = stamps[stamps.length - 1];
    }
    const head = stamps[stamps.length - 1];
    if (head) head.born = now;
    if (stamps.length > MAX) stamps.splice(0, stamps.length - MAX);
    if (!running) {
      running = true;
      rafId = requestAnimationFrame(frame);
    }
  };
  const onLeave = () => {
    last = null;
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    canvas.remove();
  };
}
