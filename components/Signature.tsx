import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { RotateCcw, Eraser, Undo2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  type PenStyle,
  SIGNATURE_VIEWBOX,
  type SignaturePoint,
  TANISHQ_STROKES,
  buildSignatureSvgMarkup,
  estimateStrokeLength,
  getPenBaseWidth,
  pointsToSmoothSvgPath,
} from '@/src/utils/signatureInk';

export interface SignatureHandle {
  play: () => void;
  clear: () => void;
  undo: () => void;
  getStrokes: () => SignaturePoint[][];
  toSVG: () => string;
  toDataURL: (type?: string) => Promise<string>;
}

export interface SignatureProps {
  mode?: 'play' | 'sign';
  strokes?: SignaturePoint[][];
  pen?: PenStyle;
  thickness?: number;
  speed?: number;
  autoplay?: boolean;
  loop?: boolean;
  pause?: number;
  frame?: boolean;
  line?: boolean;
  name?: string;
  role?: string;
  placeholder?: string;
  aspect?: number;
  intro?: boolean;
  theme?: 'auto' | 'light' | 'dark';
  inkColor?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const Signature = forwardRef<SignatureHandle, SignatureProps>(function Signature(
  {
    mode = 'play',
    strokes: initialStrokes = TANISHQ_STROKES,
    pen = 'fountain',
    thickness = 1,
    speed = 1,
    autoplay = true,
    loop = false,
    pause = 2400,
    frame = true,
    line = true,
    name,
    role,
    placeholder = 'Sign here',
    aspect = 2.65,
    intro = true,
    theme = 'auto',
    inkColor = 'var(--brand-ink, #161412)',
    className,
    style,
  },
  ref,
) {
  const [drawnStrokes, setDrawnStrokes] = useState<SignaturePoint[][]>([]);
  const [activeStroke, setActiveStroke] = useState<SignaturePoint[] | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const drawingRef = useRef(false);

  const activeStrokes = useMemo(() => {
    if (mode === 'sign') {
      return activeStroke ? [...drawnStrokes, activeStroke] : drawnStrokes;
    }
    return initialStrokes;
  }, [mode, activeStroke, drawnStrokes, initialStrokes]);

  const strokePaths = useMemo(
    () =>
      activeStrokes.map((pts) => ({
        d: pointsToSmoothSvgPath(pts),
        length: estimateStrokeLength(pts),
      })),
    [activeStrokes],
  );

  const strokeWidth = useMemo(() => getPenBaseWidth(pen, thickness), [pen, thickness]);

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
  }, []);

  const revealAllInstantly = useCallback(() => {
    pathRefs.current.forEach((pathEl) => {
      if (!pathEl) return;
      pathEl.style.strokeDasharray = 'none';
      pathEl.style.strokeDashoffset = '0';
      pathEl.style.opacity = '1';
    });
    setIsPlaying(false);
  }, []);

  const runPlayback = useCallback(() => {
    if (mode !== 'play') return;
    cancelAnimation();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const lengths = strokePaths.map((s) => {
      return s.length;
    });

    if (prefersReducedMotion || lengths.length === 0) {
      revealAllInstantly();
      return;
    }

    // Measure actual rendered SVG path lengths when available for exact dash timing
    const measuredLengths = strokePaths.map((item, idx) => {
      const pathEl = pathRefs.current[idx];
      if (pathEl && typeof pathEl.getTotalLength === 'function') {
        try {
          return Math.max(pathEl.getTotalLength(), 2);
        } catch {
          return item.length;
        }
      }
      return item.length;
    });

    measuredLengths.forEach((len, idx) => {
      const pathEl = pathRefs.current[idx];
      if (!pathEl) return;
      pathEl.style.strokeDasharray = `${len} ${len}`;
      pathEl.style.strokeDashoffset = `${len}`;
      pathEl.style.opacity = '1';
    });

    const safeSpeed = Math.max(0.25, speed);
    const pixelsPerSecond = 520 * safeSpeed;
    const strokeGapMs = 65 / safeSpeed;
    const segments = measuredLengths.map((len) => {
      const durationMs = Math.max(95, (len / pixelsPerSecond) * 1000);
      return { len, durationMs };
    });

    const timeline: { startMs: number; endMs: number; len: number }[] = [];
    let cursorMs = intro ? 180 : 0;
    for (const seg of segments) {
      timeline.push({
        startMs: cursorMs,
        endMs: cursorMs + seg.durationMs,
        len: seg.len,
      });
      cursorMs += seg.durationMs + strokeGapMs;
    }
    const totalDurationMs = cursorMs;

    setIsPlaying(true);
    let startedAt: number | null = null;

    const tick = (now: number) => {
      if (startedAt === null) startedAt = now;
      const elapsed = now - startedAt;

      for (let i = 0; i < timeline.length; i += 1) {
        const pathEl = pathRefs.current[i];
        if (!pathEl) continue;
        const { startMs, endMs, len } = timeline[i];
        if (elapsed <= startMs) {
          pathEl.style.strokeDashoffset = `${len}`;
        } else if (elapsed >= endMs) {
          pathEl.style.strokeDashoffset = '0';
        } else {
          const rawT = (elapsed - startMs) / Math.max(1, endMs - startMs);
          // Smooth calligraphic ease-in-out
          const eased =
            rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
          pathEl.style.strokeDashoffset = `${len * (1 - eased)}`;
        }
      }

      if (elapsed < totalDurationMs) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        revealAllInstantly();
        if (loop) {
          loopTimerRef.current = window.setTimeout(() => {
            runPlayback();
          }, Math.max(400, pause));
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [mode, cancelAnimation, strokePaths, revealAllInstantly, speed, intro, loop, pause]);

  useEffect(() => {
    if (mode !== 'play') {
      cancelAnimation();
      revealAllInstantly();
      return;
    }
    if (autoplay) {
      runPlayback();
    } else {
      revealAllInstantly();
    }
    return () => cancelAnimation();
  }, [mode, autoplay, runPlayback, cancelAnimation, revealAllInstantly]);

  const toLocalPoint = useCallback((e: React.PointerEvent<SVGSVGElement>): SignaturePoint => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0, p: 0.65 };
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SIGNATURE_VIEWBOX.width;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * SIGNATURE_VIEWBOX.height;
    return {
      x: Math.max(0, Math.min(SIGNATURE_VIEWBOX.width, x)),
      y: Math.max(0, Math.min(SIGNATURE_VIEWBOX.height, y)),
      t: performance.now(),
      p: e.pressure > 0 ? e.pressure : 0.7,
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode !== 'sign') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = toLocalPoint(e);
    setActiveStroke([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode !== 'sign' || !drawingRef.current) return;
    const pt = toLocalPoint(e);
    setActiveStroke((prev) => (prev ? [...prev, pt] : [pt]));
  };

  const finishStroke = () => {
    if (mode !== 'sign' || !drawingRef.current) return;
    drawingRef.current = false;
    setActiveStroke((prev) => {
      if (prev && prev.length > 0) {
        setDrawnStrokes((existing) => [...existing, prev]);
      }
      return null;
    });
  };

  const clearPad = useCallback(() => {
    if (mode === 'sign') {
      setDrawnStrokes([]);
      setActiveStroke(null);
    } else {
      runPlayback();
    }
  }, [mode, runPlayback]);

  const undoStroke = useCallback(() => {
    if (mode !== 'sign') return;
    setDrawnStrokes((prev) => prev.slice(0, -1));
  }, [mode]);

  const toSVG = useCallback(() => {
    return buildSignatureSvgMarkup({
      strokes: activeStrokes,
      pen,
      thickness,
      inkColor: inkColor.startsWith('var(') ? '#161412' : inkColor,
    });
  }, [activeStrokes, pen, thickness, inkColor]);

  const toDataURL = useCallback(
    async (type = 'image/png') => {
      const svgMarkup = toSVG();
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      try {
        const img = new Image();
        img.src = url;
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to render signature image'));
        });
        const canvas = document.createElement('canvas');
        canvas.width = SIGNATURE_VIEWBOX.width * 2;
        canvas.height = SIGNATURE_VIEWBOX.height * 2;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        return canvas.toDataURL(type);
      } finally {
        URL.revokeObjectURL(url);
      }
    },
    [toSVG],
  );

  useImperativeHandle(
    ref,
    () => ({
      play: runPlayback,
      clear: clearPad,
      undo: undoStroke,
      getStrokes: () => activeStrokes,
      toSVG,
      toDataURL,
    }),
    [runPlayback, clearPad, undoStroke, activeStrokes, toSVG, toDataURL],
  );

  const showPlaceholder = mode === 'sign' && activeStrokes.length === 0;
  const resolvedDark = theme === 'dark';

  return (
    <figure
      className={cn(
        'rbit-signature',
        frame && 'rbit-signature--framed',
        resolvedDark && 'rbit-signature--dark',
        className,
      )}
      style={style}
      data-mode={mode}
      data-pen={pen}
    >
      <div
        className="rbit-signature__stage"
        style={{ aspectRatio: String(aspect) }}
      >
        {showPlaceholder ? (
          <span className="rbit-signature__placeholder" aria-hidden="true">
            {placeholder}
          </span>
        ) : null}

        <svg
          ref={svgRef}
          className={cn(
            'rbit-signature__svg',
            mode === 'sign' && 'rbit-signature__svg--interactive',
          )}
          viewBox={`0 0 ${SIGNATURE_VIEWBOX.width} ${SIGNATURE_VIEWBOX.height}`}
          role="img"
          aria-label={
            mode === 'play'
              ? `Handwritten signature of tanishq${role ? `, ${role}` : ''}`
              : 'Interactive signature pad'
          }
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        >
          {strokePaths.map((stroke, idx) => (
            <path
              key={`${mode}-${idx}`}
              ref={(el) => {
                pathRefs.current[idx] = el;
              }}
              d={stroke.d}
              fill="none"
              stroke={inkColor}
              strokeWidth={
                pen === 'fountain' && idx === 3
                  ? strokeWidth * 1.15
                  : strokeWidth
              }
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={pen === 'marker' ? 0.88 : 0.96}
            />
          ))}
        </svg>

        {mode === 'play' ? (
          <button
            type="button"
            className="rbit-signature__action"
            onClick={runPlayback}
            aria-label="Replay signature"
            title="Replay signature"
          >
            <RotateCcw
              size={14}
              strokeWidth={1.75}
              className={isPlaying ? 'animate-spin' : undefined}
              aria-hidden="true"
            />
          </button>
        ) : (
          <div className="rbit-signature__pad-actions">
            <button
              type="button"
              className="rbit-signature__action"
              onClick={undoStroke}
              disabled={drawnStrokes.length === 0}
              aria-label="Undo last stroke"
              title="Undo"
            >
              <Undo2 size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="rbit-signature__action"
              onClick={clearPad}
              disabled={drawnStrokes.length === 0}
              aria-label="Clear signature"
              title="Clear"
            >
              <Eraser size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {line ? <div className="rbit-signature__line" aria-hidden="true" /> : null}

      {name || role ? (
        <figcaption className="rbit-signature__meta">
          {name ? <span className="rbit-signature__name">{name}</span> : null}
          {role ? <span className="rbit-signature__role">{role}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
});

export default Signature;
