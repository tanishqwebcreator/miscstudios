import type Lenis from 'lenis';
import type { ProjectItem } from '../data/projects';
import { nexoraDots } from './particleField';

const RADIUS = 6;
const CAMERA_Z = 19;
const CARD_W = 5.6;
const CARD_H = CARD_W / 1.6;
const STEP = 1.2;
const TILT = 0.2;
const LEAN_BACK = 0.1;
const TIP_BACK = 2;
const LEAN_SPEED = 0.02;
const FADE_FROM = 1.15;
const FADE_TO = 1.62;
const SEG_X = 64;

const VERT = /* glsl */ `
uniform float uAlong;
uniform float uSpan;
varying vec2 vUv;
varying float vEdge;
void main() {
  vUv = uv;
  vEdge = abs(uAlong + (uv.x - 0.5) * uSpan);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform float uAspect;
uniform float uRadius;
uniform float uHover;
uniform float uReady;
uniform vec2 uFade;
uniform float uCell;
uniform vec3 uDot;
varying vec2 vUv;
varying float vEdge;
float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float hash(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float d = roundedBox(p, vec2(uAspect, 1.0) * 0.5, uRadius);
  float aa = fwidth(d);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  vec4 tex = texture2D(uTex, vUv);
  float cover = (1.0 - smoothstep(uFade.x, uFade.y, vEdge)) * uReady;
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  vec2 f = fract(gl_FragCoord.xy / uCell) - 0.5;
  float v = cover * 1.5 - hash(cell) * 0.45;
  float side = v >= 1.0 ? 1.0 : (v > 0.0 ? mix(0.5, 1.0, v) : 0.0);
  float inDot = side > 0.0 ? step(max(abs(f.x), abs(f.y)), side * 0.5) : 0.0;
  vec3 col = v >= 1.0 ? tex.rgb : uDot;
  gl_FragColor = vec4(col, mask * inDot);
  #include <colorspace_fragment>
  float sheen = smoothstep(0.55, 0.0, abs(vUv.x - vUv.y * 0.35 - 0.45)) * 0.09;
  float rim = 1.0 - smoothstep(0.0, 0.012, -d);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.9, rim * 0.5) + sheen;
  if (gl_FragColor.a < 0.002) discard;
}`;

function webglOk() {
  return 'WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window;
}

function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function acquireWebGLContext(
  canvas: HTMLCanvasElement
): { gl: WebGL2RenderingContext | WebGLRenderingContext; isSoftwareGl: boolean } | null {
  try {
    const attrs: WebGLContextAttributes = {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
    };
    const gl =
      (canvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl', attrs) as WebGLRenderingContext | null);
    if (!gl || gl.isContextLost()) return null;
    return { gl, isSoftwareGl: isSoftwareRenderer(gl) };
  } catch {
    return null;
  }
}

export function mountWorkOrbit(
  section: HTMLElement,
  items: ProjectItem[],
  getLenis: () => Lenis | null,
  onNavigateProject: (item: ProjectItem) => void
): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !webglOk() || !items.length) {
    section.classList.remove('is-orbit');
    return () => {};
  }

  section.classList.add('is-orbit');
  let disposed = false;
  let cleanupThree: (() => void) | null = null;

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      near.disconnect();
      import('three').then(
        (THREE) => {
          if (disposed) return;
          cleanupThree = initOrbitScene(THREE, section, items, getLenis, onNavigateProject);
        },
        () => {
          section.classList.remove('is-orbit');
        }
      );
    },
    { rootMargin: '120% 0px' }
  );
  near.observe(section);

  return () => {
    disposed = true;
    near.disconnect();
    cleanupThree?.();
    section.classList.remove('is-orbit');
  };
}

function initOrbitScene(
  THREE: typeof import('three'),
  section: HTMLElement,
  items: ProjectItem[],
  getLenis: () => Lenis | null,
  onNavigateProject: (item: ProjectItem) => void
): () => void {
  const stage = section.querySelector<HTMLElement>('.work-orbit__stage');
  const canvas = section.querySelector<HTMLCanvasElement>('.work-orbit__canvas');
  if (!stage || !canvas) {
    section.classList.remove('is-orbit');
    return () => {};
  }

  const glResult = acquireWebGLContext(canvas);
  if (!glResult) {
    section.classList.remove('is-orbit');
    return () => {};
  }

  const { gl: acquiredGl, isSoftwareGl } = glResult;
  let renderer: import('three').WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: acquiredGl,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    section.classList.remove('is-orbit');
    return () => {};
  }

  const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, CAMERA_Z);

  const bottle = new THREE.Group();
  bottle.rotation.order = 'ZXY';
  bottle.rotation.z = -TILT;
  bottle.rotation.x = LEAN_BACK;
  scene.add(bottle);
  bottle.updateMatrixWorld();

  let lean = 0;
  const yAxis = new THREE.Vector3(0, 1, 0);
  const qUpright = new THREE.Quaternion();
  const qTipped = new THREE.Quaternion();
  const qForward = new THREE.Quaternion().setFromEuler(new THREE.Euler(LEAN_BACK, 0, TILT, 'ZXY'));
  const qBack = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(LEAN_BACK, 0, -TILT * TIP_BACK, 'ZXY')
  );

  // Curved screen geometry
  const spanAngle = CARD_W / RADIUS;
  const geometry = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SEG_X; i++) {
    const u = i / SEG_X;
    const a = (u - 0.5) * spanAngle;
    const x = RADIUS * Math.sin(a);
    const z = RADIUS * Math.cos(a) - RADIUS;
    pos.push(x, -CARD_H / 2, z, x, CARD_H / 2, z);
    uv.push(u, 0, u, 1);
  }
  for (let i = 0; i < SEG_X; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);

  const slotTexture = (lines: [string, string]) => {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 1000;
    const x = c.getContext('2d')!;
    x.fillStyle = '#fffdf9';
    x.fillRect(0, 0, c.width, c.height);
    x.setLineDash([18, 14]);
    x.lineWidth = 4;
    x.strokeStyle = '#003af9';
    x.strokeRect(40, 40, c.width - 80, c.height - 80);
    x.setLineDash([]);
    x.fillStyle = '#003af9';
    x.beginPath();
    x.arc(c.width / 2, 360, 70, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#fffdf9';
    x.lineWidth = 9;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(c.width / 2 - 28, 360);
    x.lineTo(c.width / 2 + 28, 360);
    x.moveTo(c.width / 2, 332);
    x.lineTo(c.width / 2, 388);
    x.stroke();
    x.textAlign = 'center';
    x.font = '500 104px "Overused Grotesk", Helvetica, Arial, sans-serif';
    x.fillStyle = '#161412';
    x.fillText(lines[0], c.width / 2, 600);
    x.fillStyle = '#6e675e';
    x.fillText(lines[1], c.width / 2, 710);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texturesToDispose: import('three').Texture[] = [];
  const materialsToDispose: import('three').ShaderMaterial[] = [];

  let disposed = false;
  let contextLost = false;
  let frameId = 0;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      frameId = window.setTimeout(cb, 16);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 4);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 16);
      }
    };
    frameId = window.setTimeout(poll, 4);
  };

  const meshes = items.map((item, i) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: {
        uTex: { value: null },
        uAspect: { value: CARD_W / CARD_H },
        uRadius: { value: 0.045 },
        uHover: { value: 0 },
        uReady: { value: 0 },
        uFade: { value: new THREE.Vector2(FADE_FROM, FADE_TO) },
        uAlong: { value: 0 },
        uSpan: { value: CARD_W / RADIUS },
        uCell: { value: nexoraDots.GAP * renderer.getPixelRatio() },
        uDot: { value: new THREE.Color(nexoraDots.color(canvas)) },
      },
    });
    materialsToDispose.push(mat);

    const mesh = new THREE.Mesh(geometry, mat);
    mesh.userData = { index: i, hover: 0, ready: 0, loaded: false };
    scene.add(mesh);

    const done = (tex: import('three').Texture) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      texturesToDispose.push(tex);
      mat.uniforms.uTex.value = tex;
      mesh.userData.loaded = true;
      wake();
    };

    if (item.slot) {
      const lines: [string, string] = ['Your project.', 'Could be next.'];
      (document.fonts && document.fonts.load
        ? document.fonts.load('500 104px "Overused Grotesk"')
        : Promise.resolve()
      ).then(
        () => done(slotTexture(lines)),
        () => done(slotTexture(lines))
      );
    } else if (item.img) {
      loader.load(item.img, done);
    }
    return mesh;
  });

  const elIndex = section.querySelector<HTMLElement>('[data-orbit-index]');
  const elTotal = section.querySelector<HTMLElement>('[data-orbit-total]');
  const elTitle = section.querySelector<HTMLElement>('[data-orbit-title]');
  const elTag = section.querySelector<HTMLElement>('[data-orbit-tag]');
  const elLink = section.querySelector<HTMLAnchorElement>('[data-orbit-link]');
  const cursor = section.querySelector<HTMLElement>('.work-orbit__cursor');
  const pad = (n: number) => String(n).padStart(2, '0');
  if (elTotal) elTotal.textContent = pad(items.length);

  const span = (items.length - 1) * STEP;
  const lead = CARD_W / RADIUS / 2 + FADE_TO + 0.05;
  let scrollRot = -lead;
  let drag = 0;
  let dragTarget = 0;
  let rot = -lead;
  let current = -1;
  let running = false;
  let visible = false;
  let lastFrameAt = 0;
  const pointer = new THREE.Vector2(-9, -9);
  let hovered: import('three').Mesh | null = null;

  const readScroll = () => {
    const r = section.getBoundingClientRect();
    const padTop = parseFloat(getComputedStyle(section).paddingTop) || 0;
    const total = r.height - padTop - window.innerHeight;
    const p = total > 0 ? Math.min(1, Math.max(0, -(r.top + padTop) / total)) : 0;
    scrollRot = -lead + p * (span + lead * 2);
  };

  const resize = () => {
    if (disposed) return;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 58 : 32;
    camera.updateProjectionMatrix();
    wake();
  };

  const nearest = (angle: number) =>
    Math.min(items.length - 1, Math.max(0, Math.round(angle / STEP)));

  const setCaption = (i: number) => {
    if (i === current) return;
    current = i;
    const item = items[i];
    if (elIndex) elIndex.textContent = pad(i + 1);
    if (elTitle) elTitle.textContent = item.title;
    if (elTag) elTag.textContent = item.tag;
    if (elLink) {
      elLink.setAttribute('href', item.href);
      const isExternal = /^https?:\/\//i.test(item.href);
      if (isExternal) {
        elLink.setAttribute('target', '_blank');
        elLink.setAttribute('rel', 'noopener noreferrer');
      } else {
        elLink.removeAttribute('target');
        elLink.removeAttribute('rel');
      }
      elLink.querySelectorAll('.btn__label').forEach((l) => {
        l.textContent = item.slot
          ? 'Start a project'
          : isExternal
            ? 'Visit website'
            : 'View case study';
      });
    }
    section.dataset.activeProject = pad(i + 1);
    section.style.setProperty('--orbit-pulse', String(Math.random()));
    section.classList.remove('is-switch');
    void section.offsetWidth;
    section.classList.add('is-switch');
  };

  const raycaster = new THREE.Raycaster();
  const pick = () => {
    if (pointer.x < -2) return null;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(meshes, false);
    for (const h of hits) {
      const m = h.object as import('three').Mesh;
      const mat = m.material as import('three').ShaderMaterial;
      const u = mat.uniforms;
      const uvHit = h.uv;
      if (!uvHit) continue;
      const a = Math.abs(u.uAlong.value + (uvHit.x - 0.5) * u.uSpan.value);
      if (a < FADE_FROM) return m;
    }
    return null;
  };

  const dtLerp = (k60: number, dtFrames: number) => 1 - Math.pow(1 - k60, dtFrames);

  const frame = () => {
    if (!running || disposed || contextLost) return;
    const now = performance.now();
    const dtFrames = lastFrameAt ? Math.min(8, Math.max(0.5, (now - lastFrameAt) / 16.667)) : 1;
    lastFrameAt = now;

    readScroll();
    drag += (dragTarget - drag) * dtLerp(0.14, dtFrames);
    const goal = scrollRot + drag;
    const before = rot;
    rot += (goal - rot) * dtLerp(0.16, dtFrames);
    const want = Math.max(-1, Math.min(1, (rot - before) / (LEAN_SPEED * dtFrames)));
    const kLean = dtLerp(Math.abs(want) > Math.abs(lean) ? 0.12 : 0.045, dtFrames);
    lean += (want - lean) * kLean;
    if (Math.abs(lean) < 0.0005 && Math.abs(want) < 0.001) lean = 0;

    const kHover = dtLerp(0.15, dtFrames);
    const kReady = dtLerp(0.18, dtFrames);

    meshes.forEach((m, i) => {
      const along = i * STEP - rot;
      m.position
        .set(RADIUS * Math.sin(along), 0, RADIUS * Math.cos(along))
        .applyQuaternion(bottle.quaternion);
      qUpright.setFromAxisAngle(yAxis, along);
      qTipped.copy(lean < 0 ? qBack : qForward).multiply(qUpright);
      m.quaternion.copy(qUpright).slerp(qTipped, Math.abs(lean));
      const mat = m.material as import('three').ShaderMaterial;
      const u = mat.uniforms;
      u.uAlong.value = along;
      m.renderOrder = Math.round(Math.cos(along) * 100);
      const isHover = m === hovered;
      m.userData.hover += ((isHover ? 1 : 0) - m.userData.hover) * kHover;
      u.uHover.value = m.userData.hover;
      const s = 1 + m.userData.hover * 0.035;
      m.scale.set(s, s, s);
      if (m.userData.loaded) m.userData.ready += (1 - m.userData.ready) * kReady;
      u.uReady.value = m.userData.ready;
    });

    setCaption(nearest(rot));
    section.classList.toggle('is-empty', Math.abs(rot - nearest(rot) * STEP) > STEP * 0.75);
    hovered = dragging ? null : pick();
    stage.classList.toggle('is-pointing', !!hovered);
    if (cursor) cursor.classList.toggle('is-on', !!hovered);

    renderer.render(scene, camera);

    const settled =
      Math.abs(goal - rot) < 0.0005 &&
      Math.abs(dragTarget - drag) < 0.0005 &&
      Math.abs(lean) < 0.001 &&
      meshes.every(
        (m) =>
          (!m.userData.loaded || m.userData.ready > 0.995) &&
          Math.abs(m.userData.hover - (m === hovered ? 1 : 0)) < 0.005
      ) &&
      meshes.every((m) => m.userData.loaded);
    if (settled || !visible) {
      running = false;
      lastFrameAt = 0;
      return;
    }
    if (isSoftwareGl) afterDraw(frame);
    else frameId = requestAnimationFrame(frame);
  };

  function wake() {
    if (running || !visible || disposed || contextLost) return;
    running = true;
    lastFrameAt = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
    },
    { rootMargin: '10% 0px' }
  );
  io.observe(stage);

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', resize);
  readScroll();
  rot = scrollRot;
  resize();

  let dragging = false;
  let startX = 0;
  let lastX = 0;
  let moved = 0;
  let vel = 0;
  let lastT = 0;

  const toNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    );
    if (cursor) {
      cursor.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
    }
  };

  const settleTo = (to: number) => {
    const r = section.getBoundingClientRect();
    const padTop = parseFloat(getComputedStyle(section).paddingTop) || 0;
    const total = r.height - padTop - window.innerHeight;
    const into = -(r.top + padTop);
    if (total <= 0 || into < -1 || into > total + 1) {
      dragTarget += to - (scrollRot + dragTarget);
      wake();
      return;
    }
    const p = Math.min(1, Math.max(0, (to + lead) / (span + lead * 2)));
    const y = window.scrollY + (p * total - into);
    const goalNow = scrollRot + drag;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    window.scrollTo(0, y);
    readScroll();
    drag = goalNow - scrollRot;
    dragTarget = 0;
    wake();
  };

  const snap = () => {
    settleTo(nearest(scrollRot + dragTarget) * STEP);
  };

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    startX = lastX = e.clientX;
    moved = 0;
    vel = 0;
    lastT = performance.now();
    canvas.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
    wake();
  };

  const onPointerMove = (e: PointerEvent) => {
    toNdc(e);
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved = Math.max(moved, Math.abs(e.clientX - startX));
      const k = (STEP * 1.5) / stage.clientWidth;
      dragTarget -= dx * k;
      const now = performance.now();
      vel = ((-dx * k) / Math.max(1, now - lastT)) * 16;
      lastT = now;
    }
    wake();
  };

  const release = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
    if (moved < 6) {
      const hit = pick();
      if (hit) {
        onNavigateProject(items[hit.userData.index]);
        return;
      }
    }
    if (performance.now() - lastT < 90) dragTarget += vel * 10;
    snap();
    wake();
  };

  const onPointerLeave = () => {
    pointer.set(-9, -9);
    wake();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', onPointerLeave);

  const step = (dir: number) => {
    const to = Math.min(items.length - 1, Math.max(0, nearest(scrollRot + dragTarget) + dir));
    settleTo(to * STEP);
  };

  const stepButtons = Array.from(section.querySelectorAll<HTMLElement>('[data-orbit-step]'));
  const stepHandlers = stepButtons.map((b) => {
    const fn = () => step(Number(b.getAttribute('data-orbit-step')));
    b.addEventListener('click', fn);
    return { b, fn };
  });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };
  stage.addEventListener('keydown', onKeyDown);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    running = false;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  };
  const onContextRestored = () => {
    contextLost = false;
    wake();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  setCaption(0);

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    io.disconnect();
    window.removeEventListener('scroll', wake);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', release);
    canvas.removeEventListener('pointercancel', release);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    stepHandlers.forEach(({ b, fn }) => b.removeEventListener('click', fn));
    stage.removeEventListener('keydown', onKeyDown);
    geometry.dispose();
    materialsToDispose.forEach((m) => m.dispose());
    texturesToDispose.forEach((t) => t.dispose());
    renderer.dispose();
  };
}
