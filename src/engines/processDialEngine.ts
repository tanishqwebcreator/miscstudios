import type Lenis from 'lenis';
import { clamp, computeIdleSnapTarget, computeStepVisuals, padTwo } from '../utils/processMath';

export function mountProcessDial(
  section: HTMLElement,
  getLenis: () => Lenis | null
): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = section.querySelector<HTMLElement>('.pdial__stage');
  const steps = Array.from(section.querySelectorAll<HTMLElement>('.pdial__step'));
  const nums = Array.from(section.querySelectorAll<HTMLElement>('.pdial__num'));
  const wheel = section.querySelector<HTMLElement>('.pdial__wheel');
  const indexEl = section.querySelector<HTMLElement>('[data-pdial-index]');
  const canvas = section.querySelector<HTMLCanvasElement>('.pdial__particles');
  const dialEl = section.querySelector<HTMLElement>('.pdial__dial');
  const LAST = steps.length - 1;
  if (!stage || LAST < 1) return () => {};

  let stepAngle = 28;
  let dialDir = 1;
  const readDial = () => {
    if (!dialEl) return;
    const cs = getComputedStyle(dialEl);
    stepAngle = parseFloat(cs.getPropertyValue('--step-angle')) || 28;
    dialDir = parseFloat(cs.getPropertyValue('--dial-dir')) || 1;
  };

  section.classList.add('is-dial');

  const GAP = 4;
  const DOT = 2;
  let COUNT = 0;
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  let W = 0;
  let H = 0;
  let sets: Float32Array[] = [];
  let px = new Float32Array(0);
  let py = new Float32Array(0);
  let vx = new Float32Array(0);
  let vy = new Float32Array(0);
  let burst = new Float32Array(0);
  let dotColor = '#003af9';
  const dotSize = DOT;
  const pointer = { x: -9999, y: -9999 };
  let fieldSize = 0;

  const sample = (d: string, size: number) => {
    const off = document.createElement('canvas');
    off.width = off.height = size;
    const o = off.getContext('2d', { willReadFrequently: true });
    if (!o) return [] as Array<[number, number]>;
    o.scale(size / 24, size / 24);
    o.lineWidth = 0.9;
    o.lineCap = 'round';
    o.lineJoin = 'round';
    o.strokeStyle = '#fff';
    o.stroke(new Path2D(d));
    const data = o.getImageData(0, 0, size, size).data;
    const pts: Array<[number, number]> = [];
    for (let y = 0; y < size; y += GAP) {
      for (let x = 0; x < size; x += GAP) {
        if (data[(y * size + x) * 4 + 3] > 128) pts.push([x, y]);
      }
    }
    for (let i = pts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pts[i], pts[j]] = [pts[j], pts[i]];
    }
    return pts;
  };

  const build = () => {
    if (!ctx || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const wide = window.innerWidth >= 1024;
    fieldSize = Math.round(wide ? Math.min(W * 0.98, H * 0.93) : Math.min(W * 0.98, H * 0.96));
    const ox = wide ? W - fieldSize + fieldSize * 0.02 : (W - fieldSize) / 2;
    const oy = wide ? H - fieldSize : (H - fieldSize) / 2;

    const raw = steps.map((s) => sample(s.dataset.icon || '', fieldSize));
    COUNT = Math.max(1, ...raw.map((p) => p.length));
    sets = raw.map((pts) => {
      const out = new Float32Array(COUNT * 2);
      const n = pts.length || 1;
      for (let i = 0; i < COUNT; i++) {
        const p = pts[i % n] || [fieldSize / 2, fieldSize / 2];
        out[i * 2] = p[0] + ox;
        out[i * 2 + 1] = p[1] + oy;
      }
      return out;
    });
    px = new Float32Array(COUNT);
    py = new Float32Array(COUNT);
    vx = new Float32Array(COUNT);
    vy = new Float32Array(COUNT);
    burst = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.35 + Math.random() * 0.65;
      burst[i * 2] = Math.cos(a) * r;
      burst[i * 2 + 1] = Math.sin(a) * r;
    }
    const c = getComputedStyle(canvas).getPropertyValue('--dot-color').trim();
    if (c) dotColor = c;
  };

  const REACH = 175;
  const PUSH = 6500;
  const SPRING = 0.05;
  const FRICTION = 0.9;

  const stepParticles = (f: number) => {
    if (!ctx || !sets.length) return;
    const i0 = clamp(Math.floor(f), 0, LAST);
    const i1 = Math.min(i0 + 1, LAST);
    const raw = clamp(f - i0, 0, 1);
    const t = raw * raw * (3 - 2 * raw);
    const a = sets[i0];
    const b = sets[i1];
    const spread = Math.sin(Math.PI * t) * fieldSize * 0.32;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    for (let i = 0; i < COUNT; i++) {
      const hx = a[i * 2] + (b[i * 2] - a[i * 2]) * t + burst[i * 2] * spread;
      const hy = a[i * 2 + 1] + (b[i * 2 + 1] - a[i * 2 + 1]) * t + burst[i * 2 + 1] * spread;
      if (!reduced) {
        const dx = hx + px[i] - pointer.x;
        const dy = hy + py[i] - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < REACH * REACH) {
          const force = PUSH / Math.max(d2, 400);
          const d = Math.sqrt(d2) || 1;
          vx[i] += (dx / d) * force;
          vy[i] += (dy / d) * force;
        }
        vx[i] = (vx[i] - px[i] * SPRING) * FRICTION;
        vy[i] = (vy[i] - py[i] * SPRING) * FRICTION;
        px[i] += vx[i];
        py[i] += vy[i];
      }
      ctx.rect(hx + px[i], hy + py[i], dotSize, dotSize);
    }
    ctx.fill();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
  };
  const onPointerLeave = () => {
    pointer.x = -9999;
    pointer.y = -9999;
  };
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerleave', onPointerLeave);

  const progress = () => {
    const r = section.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
  };

  let f = 0;
  let active = -1;
  const layout = () => {
    steps.forEach((s, i) => {
      const vis = computeStepVisuals(i, f);
      s.style.transform = `translateY(calc(-50% + ${vis.offsetSvh.toFixed(3)}svh))`;
      s.style.filter = vis.blurPx > 0.06 ? `blur(${vis.blurPx.toFixed(2)}px)` : 'none';
      s.style.opacity = vis.opacity.toFixed(3);
      s.style.visibility = vis.hidden ? 'hidden' : '';
    });
    if (wheel) wheel.style.transform = `rotate(${(-dialDir * f * stepAngle).toFixed(3)}deg)`;
    const now = clamp(Math.round(f), 0, LAST);
    if (now !== active) {
      active = now;
      nums.forEach((n, i) => n.classList.toggle('is-active', i === now));
      steps.forEach((s, i) => s.classList.toggle('is-active', i === now));
      if (indexEl) indexEl.textContent = padTwo(now + 1);
      section.dataset.activeStep = padTwo(now + 1);
    }
  };

  let visible = false;
  let running = false;
  let built = false;
  let disposed = false;
  let rafId = 0;

  function firstBuild() {
    if (built) return;
    built = true;
    readDial();
    build();
    f = progress() * LAST;
    layout();
    stepParticles(f);
  }

  const frame = () => {
    if (!running || disposed) return;
    f = progress() * LAST;
    layout();
    stepParticles(f);
    if (!visible) {
      running = false;
      return;
    }
    rafId = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (running || !visible || disposed) return;
    firstBuild();
    running = true;
    rafId = requestAnimationFrame(frame);
  };

  let io: IntersectionObserver | null = null;
  let nearIo: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
    });
    io.observe(section);

    nearIo = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        nearIo?.disconnect();
        firstBuild();
      },
      { rootMargin: '100% 0px' }
    );
    nearIo.observe(section);
  } else {
    visible = true;
    firstBuild();
    wake();
  }

  let resizeTimer: number | undefined;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!built || disposed) return;
      readDial();
      build();
      wake();
    }, 150);
  };
  window.addEventListener('resize', onResize);

  const SNAP_IDLE = 380;
  const SNAP_TIME = 1.1;
  let snapTimer: number | undefined;
  let snapping = false;
  const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

  const snap = () => {
    if (disposed) return;
    const r = section.getBoundingClientRect();
    const top = computeIdleSnapTarget(r.top, r.height, window.innerHeight, window.scrollY, LAST);
    if (top === null) return;
    snapping = true;
    const done = () => {
      snapping = false;
    };
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(top, { duration: SNAP_TIME, easing: easeOut, onComplete: done });
    } else {
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
      window.setTimeout(done, SNAP_TIME * 1000);
    }
  };

  const onScroll = () => {
    if (snapping) return;
    clearTimeout(snapTimer);
    snapTimer = window.setTimeout(snap, SNAP_IDLE);
  };
  const cancelSnap = () => {
    snapping = false;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('wheel', cancelSnap, { passive: true });
  window.addEventListener('touchstart', cancelSnap, { passive: true });

  const focusHandlers: Array<{ el: HTMLElement; fn: () => void }> = [];
  steps.forEach((s, i) => {
    const fn = () => {
      requestAnimationFrame(() => {
        const top = section.getBoundingClientRect().top + window.scrollY;
        const total = section.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + total * (i / LAST), behavior: 'instant' as ScrollBehavior });
      });
    };
    s.addEventListener('focusin', fn);
    focusHandlers.push({ el: s, fn });
  });

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    clearTimeout(resizeTimer);
    clearTimeout(snapTimer);
    io?.disconnect();
    nearIo?.disconnect();
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('wheel', cancelSnap);
    window.removeEventListener('touchstart', cancelSnap);
    focusHandlers.forEach(({ el, fn }) => el.removeEventListener('focusin', fn));
    section.classList.remove('is-dial');
  };
}
