/**
 * 02 · Image, "The viewfinder" (docs/04 §2). Six hours of one hotel day, pinned at about
 * 100 vh each. Between hours the next frame arrives through a light wipe from its window side
 * (src/modules/image/shader.ts). A viewfinder cursor (src/modules/cursor) frames the picture;
 * a click is the shutter, and the framed crop drops into "Your roll". The shared hour store moves
 * as each wipe passes its midpoint, so the nav clock follows the day.
 *
 * Everything is read from the static DOM (the frames list, captions and chips). Without WebGL2,
 * with reduced motion or with JS off, the static layout (hourView) is the chapter.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hourView } from '../../ui/hour-view';
import { program, uniforms, texture, loadImage, clamp, smoothstep } from '../../gl/util';
import { setHour, HOURS, type Hour } from '../../stores/hour';
import { shutter } from '../../stores/sound';
import { createViewfinder, type Viewfinder } from '../cursor';
import { VS, FS } from './shader';

type Vec2 = [number, number];

const HOLD_END = 0.82; // a wipe starts at 82% of an hour…
const WIPE = 0.36; // …and lasts 0.36 hour, centred on the boundary
const SETTLE = 0.7; // extra after Night for the chapter word
const OVERSCAN = 1.06;
const PAN = 0.02;
const ROLL_MAX = 6;

const U = [
  'u_res',
  'u_dpr',
  'u_a',
  'u_b',
  'u_aT',
  'u_aS',
  'u_bT',
  'u_bS',
  'u_haveA',
  'u_haveB',
  'u_t',
  'u_dir',
  'u_dirOff',
  'u_vf',
  'u_vfOn',
];

const win = (v: number, a: number, b: number, c: number, d: number) =>
  smoothstep((v - a) / (b - a)) * (1 - smoothstep((v - c) / (d - c)));

export function init(root: HTMLElement): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const staticView = () => hourView(root, 'image');
  if (reduced) return staticView();
  const stage = root.querySelector<HTMLElement>(':scope > .wrap');
  const frameEls = Array.from(root.querySelectorAll<HTMLElement>('.frame[data-ak-hour]'));
  if (!stage || frameEls.length !== 6) return staticView();
  const canvas = document.createElement('canvas');
  canvas.className = 'vf-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return staticView();
  let prog: WebGLProgram;
  try {
    prog = program(gl, VS, FS);
  } catch (err) {
    console.error('[ak] image shader', err);
    return staticView();
  }
  const u = uniforms(gl, prog, U);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const phone = () => window.innerWidth < 768;

  // ---- the hours, from the DOM ----
  const frames = frameEls.map((el) => {
    const dir = el.dataset.akLightDir ?? 'left';
    return {
      el,
      hour: el.dataset.akHour as Hour,
      caption: el.querySelector<HTMLElement>('.frame__caption'),
      time: el.dataset.akTime ?? '',
      label: el.querySelector('.frame__hour')?.textContent ?? '',
      readout: (el.dataset.akReadout ?? '').replace(/\s*·\s*/g, '  '),
      // the light travels away from the window: s = 0 at the window side
      dir: (dir === 'right' ? [-1, 0] : dir === 'top' ? [0, 1] : [1, 0]) as Vec2,
      dirOff: dir === 'right' ? 1 : 0,
      tex: null as WebGLTexture | null,
      w: 0,
      h: 0,
    };
  });
  const head = root.querySelector<HTMLElement>('.chapter__head');
  const chips = root.querySelector<HTMLElement>('.chips');
  const word = root.querySelector<HTMLElement>('.chapter-word');
  const rollLine = root.querySelector<HTMLElement>('[data-ak-roll-line]');
  const hint = root.querySelector<HTMLElement>('[data-ak-hint]');
  const saveBtn = root.querySelector<HTMLButtonElement>('[data-ak-save]');

  // ---- textures: small first, larger on desktop ----
  let alive = true;
  const load = (i: number, src: string) =>
    loadImage(src).then((img) => {
      if (!alive) return;
      const f = frames[i];
      if (f.tex) gl.deleteTexture(f.tex);
      f.tex = texture(gl, img, true);
      f.w = img.naturalWidth;
      f.h = img.naturalHeight;
      draw();
    });
  frames.forEach((f, i) =>
    load(i, f.el.dataset.akSrcSmall!)
      .then(() => (phone() ? undefined : load(i, f.el.dataset.akSrc!)))
      .catch((err) => console.error('[ak] image', err)),
  );

  // ---- size ----
  let W = 1,
    H = 1,
    dpr = 1;
  const resize = () => {
    const cssW = stage.clientWidth || window.innerWidth;
    const cssH = stage.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, phone() ? 1.5 : 2);
    while (dpr > 1 && cssW * cssH * dpr * dpr > 9.5e6) dpr -= 0.25;
    W = Math.round(cssW * dpr);
    H = Math.round(cssH * dpr);
    canvas.width = W;
    canvas.height = H;
  };
  const place = (w: number, h: number, pan: Vec2) => {
    const k = Math.max(W / w, H / h) * OVERSCAN;
    const S: Vec2 = [w * k, h * k];
    const T: Vec2 = [(W - S[0]) / 2 + pan[0] * W, (H - S[1]) / 2 + pan[1] * H];
    return { S, T };
  };

  // ---- state that is a function of progress ----
  const units = 6 + SETTLE;
  let progress = 0;
  const pan: Vec2 = [0, 0];
  const panTarget: Vec2 = [0, 0];
  let vf: Viewfinder | null = null;
  let vfOn = 0;

  const state = (p: number) => {
    const uu = p * units;
    const k = clamp(Math.floor(uu), 0, 5);
    const f = uu - k;
    let a = k,
      b = k,
      t = 0;
    if (f > HOLD_END && k < 5) {
      b = k + 1;
      t = (f - HOLD_END) / WIPE;
    } else if (f < 1 - HOLD_END && k > 0 && uu < 6) {
      a = k - 1;
      t = 0.5 + f / WIPE;
    }
    return { uu, k, f, a, b, t: clamp(t, 0, 1), hour: clamp(Math.floor(uu), 0, 5) };
  };

  const draw = () => {
    if (!alive || gl.isContextLost()) return;
    const s = state(progress);
    const A = frames[s.a],
      B = frames[s.b];
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.uniform2f(u.u_res, W, H);
    gl.uniform1f(u.u_dpr, dpr);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform1i(u.u_a, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, B.tex);
    gl.uniform1i(u.u_b, 1);
    const pa = place(A.w || 16, A.h || 9, pan);
    const pb = place(B.w || 16, B.h || 9, pan);
    gl.uniform2f(u.u_aT, ...pa.T);
    gl.uniform2f(u.u_aS, ...pa.S);
    gl.uniform2f(u.u_bT, ...pb.T);
    gl.uniform2f(u.u_bS, ...pb.S);
    gl.uniform1i(u.u_haveA, A.tex ? 1 : 0);
    gl.uniform1i(u.u_haveB, B.tex ? 1 : 0);
    gl.uniform1f(u.u_t, s.a === s.b ? 0 : s.t);
    gl.uniform2f(u.u_dir, ...B.dir);
    gl.uniform1f(u.u_dirOff, B.dirOff);
    if (vf && vfOn > 0) {
      const r = vf.rect();
      gl.uniform4f(u.u_vf, r.x * dpr, r.y * dpr, r.hw * dpr, r.hh * dpr);
    } else gl.uniform4f(u.u_vf, 0, 0, 0, 0);
    gl.uniform1f(u.u_vfOn, vfOn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---- DOM overlays ----
  const set = (el: HTMLElement | null, a: number, y = 0) => {
    if (!el) return;
    el.style.opacity = a.toFixed(3);
    el.style.transform = y ? `translate3d(0, ${y.toFixed(1)}px, 0)` : '';
    el.style.visibility = a <= 0.001 ? 'hidden' : 'visible';
  };
  let lastHour = -1;
  let active = false;
  const overlays = (p: number) => {
    const s = state(p);
    frames.forEach((f, j) => {
      const a =
        j === 0 ? 1 - smoothstep((s.uu - 0.92) / 0.08) : win(s.uu, j - 0.1, j + 0.06, j + 0.92, j + 1.0);
      const a2 = j === 5 ? a * (1 - smoothstep((s.uu - 5.82) / 0.1)) : a;
      set(f.caption, a2, (1 - smoothstep((s.uu - j + 0.1) / 0.16)) * (j === 0 ? 0 : 18));
    });
    const end = smoothstep((s.uu - 5.9) / 0.25);
    set(word, end, (1 - end) * 56);
    dim.style.opacity = end.toFixed(3);
    set(rollLine, end * (roll.children.length ? 1 : 0));
    // at the end of the day the roll becomes a contact sheet
    roll.classList.toggle('is-sheet', end > 0.5 && roll.children.length > 0);
    roll.style.opacity = roll.classList.contains('is-sheet')
      ? end.toFixed(3)
      : String(vfOn > 0.5 ? 1 : 1 - end);
    set(saveBtn, end * (roll.children.length ? 1 : 0));
    if (saveBtn) {
      saveBtn.style.top = `${Math.round(roll.offsetTop + roll.offsetHeight + 28)}px`;
      saveBtn.tabIndex = end > 0.5 && roll.children.length ? 0 : -1;
    }
    set(chips, 1 - end);
    vfOn = 1 - smoothstep((s.uu - 5.85) / 0.1);
    vf?.setVisible(vfOn > 0.5);
    // once the day is over the viewfinder goes and the normal pointer comes back
    root.classList.toggle('is-vf-done', vfOn <= 0.5);
    if (hint) hint.style.opacity = vfOn.toFixed(3);
    const fr = frames[s.hour];
    const mins = Number(fr.time.slice(3)) + Math.min(9, Math.floor(clamp(s.f, 0, 1) * 10));
    vf?.setReadout(`${fr.time.slice(0, 3)}${String(mins).padStart(2, '0')}  ${fr.readout}`);
    if (active && s.hour !== lastHour) {
      lastHour = s.hour;
      setHour(HOURS[s.hour], 'image');
    }
  };

  // ---- Your roll ----
  const roll = document.createElement('ol');
  roll.className = 'vf-roll';
  roll.setAttribute('aria-hidden', 'true');
  let shots = 0;
  const takeShot = (e: MouseEvent) => {
    if (!vf || vfOn < 0.5) return;
    if ((e.target as HTMLElement).closest('a, button, input, [role=radio]')) return;
    if (vf.fine && !vf.el.classList.contains('is-on')) return;
    vf.blink();
    shutter();
    draw();
    const r = vf.rect();
    // keep the frame at 480 × 320, enough for the saved contact sheet
    const thumb = document.createElement('canvas');
    thumb.width = 480;
    thumb.height = 320;
    const ctx = thumb.getContext('2d');
    ctx?.drawImage(
      canvas,
      (r.x - r.hw) * dpr,
      (r.y - r.hh) * dpr,
      r.hw * 2 * dpr,
      r.hh * 2 * dpr,
      0,
      0,
      480,
      320,
    );
    const li = document.createElement('li');
    const cap = document.createElement('figcaption');
    const fr = frames[state(progress).hour];
    const [time, ...settings] = vf.readout().split(/\s{2,}/);
    cap.textContent = `${fr.label} · ${time}\n${settings.join('  ')}`;
    li.append(thumb, cap);
    roll.append(li);
    while (roll.children.length > ROLL_MAX) roll.firstElementChild?.remove();
    shots++;
    if (hint) hint.hidden = true;
    overlays(progress);
  };

  /** The visitor's frames as one contact sheet, saved as a PNG: the artikel: wordmark, the
   *  date, each frame with its number, hour and settings, then the tagline and how to reach us.
   *  Everything is read from the DOM: the roll, the wordmark sprite, the button's data-ak-sheet-*. */
  const saveSheet = async () => {
    const items = Array.from(roll.querySelectorAll('li'));
    if (!items.length || !saveBtn) return;
    const d = saveBtn.dataset;
    const sans = "'Archivo SemiExpanded', sans-serif";
    const serif = "'Noto Serif Display', serif";
    try {
      await Promise.all([
        document.fonts.load(`500 16px ${sans}`),
        document.fonts.load(`italic 300 40px ${serif}`),
      ]);
    } catch {
      /* system fonts will do */
    }
    const fw = 480,
      fh = 320,
      gap = 32,
      pad = 88,
      capH = 76,
      cols = Math.min(3, items.length),
      rows = Math.ceil(items.length / cols),
      headH = 150,
      footH = 210;
    const cw = pad * 2 + 3 * fw + 2 * gap;
    const gridH = rows * (fh + capH) + (rows - 1) * gap;
    const ch = pad + headH + gridH + footH + pad * 0.6;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const x = c.getContext('2d');
    if (!x) return;
    const ink = '#f3efe6',
      soft = 'rgb(243 239 230 / 0.62)',
      faint = 'rgb(243 239 230 / 0.22)',
      copper = '#d08a4c';
    x.fillStyle = '#0a120e';
    x.fillRect(0, 0, cw, ch);
    x.textBaseline = 'alphabetic';

    // head: the wordmark (from the page's own sprite, never retyped) and the date
    const sym = document.querySelector<SVGSymbolElement>('#ak-wordmark');
    const path = sym?.querySelector('path')?.getAttribute('d');
    const vb = sym
      ?.getAttribute('viewBox')
      ?.split(/[\s,]+/)
      .map(Number);
    const markH = 52;
    if (path && vb && vb.length === 4) {
      const k = markH / vb[3];
      x.save();
      x.translate(pad, pad);
      x.scale(k, k);
      x.translate(-vb[0], -vb[1]);
      x.fillStyle = ink;
      x.fill(new Path2D(path), 'evenodd');
      x.restore();
    }
    x.font = `500 16px ${sans}`;
    x.fillStyle = soft;
    x.textAlign = 'right';
    const date = new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Dubai',
    }).format(new Date());
    x.fillText(`${date} · Dubai`, cw - pad, pad + markH - 6);
    x.textAlign = 'left';
    x.fillStyle = faint;
    x.fillRect(pad, pad + headH - 40, cw - pad * 2, 1);

    // the frames, like a strip of film: frame, edge, number, hour and settings
    const top = pad + headH;
    const left = pad + ((3 - cols) * (fw + gap)) / 2;
    items.forEach((li, i) => {
      const cv = li.querySelector('canvas');
      const [line1 = '', line2 = ''] = (li.querySelector('figcaption')?.textContent ?? '').split('\n');
      const cx = left + (i % cols) * (fw + gap);
      const cy = top + Math.floor(i / cols) * (fh + capH + gap);
      if (cv) x.drawImage(cv, cx, cy, fw, fh);
      x.strokeStyle = 'rgb(243 239 230 / 0.35)';
      x.lineWidth = 1;
      x.strokeRect(cx - 4.5, cy - 4.5, fw + 9, fh + 9);
      x.font = `500 15px ${sans}`;
      x.fillStyle = copper;
      x.fillText(String(i + 1).padStart(2, '0'), cx, cy + fh + 34);
      x.fillStyle = ink;
      x.fillText(line1, cx + 40, cy + fh + 34);
      x.fillStyle = soft;
      x.fillText(line2.replace(/\s{2,}/g, '   '), cx + 40, cy + fh + 58);
    });

    // foot: the tagline (with the copper italic "art") and how to reach us
    const fy = top + gridH + 64;
    x.fillStyle = faint;
    x.fillRect(pad, fy, cw - pad * 2, 1);
    const tag = (d.akSheetTagline ?? '').split(/\*(.+?)\*/);
    let tx = pad;
    x.font = `italic 300 40px ${serif}`;
    tag.forEach((part, j) => {
      x.fillStyle = j % 2 ? copper : ink;
      x.fillText(part, tx, fy + 84);
      tx += x.measureText(part).width;
    });
    x.font = `500 16px ${sans}`;
    x.textAlign = 'right';
    const contact = [d.akSheetEmail, d.akSheetPhone, d.akSheetSite].filter(Boolean).join('   ·   ');
    x.fillStyle = ink;
    x.fillText(contact, cw - pad, fy + 74);
    x.fillStyle = soft;
    if (d.akSheetVisit) x.fillText(d.akSheetVisit, cw - pad, fy + 102);
    x.textAlign = 'left';

    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'artikel-contact-sheet.png';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  };

  const onSave = () => void saveSheet();

  // ---- go ----
  let tween: gsap.core.Tween | null = null;
  let st: ScrollTrigger | null = null;
  const proxy = { p: 0 };
  let raf = 0;
  const panLoop = () => {
    raf = 0;
    pan[0] += (panTarget[0] - pan[0]) * 0.08;
    pan[1] += (panTarget[1] - pan[1]) * 0.08;
    draw();
    if (Math.abs(panTarget[0] - pan[0]) > 1e-4 || Math.abs(panTarget[1] - pan[1]) > 1e-4)
      raf = requestAnimationFrame(panLoop);
  };
  const kickPan = () => {
    if (!raf) raf = requestAnimationFrame(panLoop);
  };
  const onVfMove = () => {
    if (!vf) return;
    const r = vf.rect();
    const on = vf.el.classList.contains('is-on');
    panTarget[0] = on ? -((r.x / (stage.clientWidth || 1)) * 2 - 1) * PAN : 0;
    panTarget[1] = on ? -((r.y / (stage.clientHeight || 1)) * 2 - 1) * PAN : 0;
    kickPan();
  };

  const scrollToHour = (i: number) => {
    if (!st) return;
    const y = st.start + ((i + 0.4) / units) * (st.end - st.start);
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number) => void } | null }).__lenis;
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y });
  };
  const onChipClick = (e: MouseEvent) => {
    const chip = (e.target as HTMLElement).closest<HTMLElement>('.chip[data-ak-hour]');
    if (!chip || !root.contains(chip)) return;
    e.stopPropagation();
    scrollToHour(HOURS.indexOf(chip.dataset.akHour as Hour));
  };
  const onChipKey = (e: KeyboardEvent) => {
    const chip = (e.target as HTMLElement).closest<HTMLElement>('.chip[data-ak-hour]');
    if (!chip || !root.contains(chip)) return;
    const i = HOURS.indexOf(chip.dataset.akHour as Hour);
    let n = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = Math.min(5, i + 1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = Math.max(0, i - 1);
    if (e.key === 'Home') n = 0;
    if (e.key === 'End') n = 5;
    if (n < 0) return;
    e.preventDefault();
    e.stopPropagation();
    scrollToHour(n);
    root.querySelector<HTMLElement>(`.chip[data-ak-hour="${HOURS[n]}"]`)?.focus({ preventScroll: true });
  };

  const staticCleanup = hourView(root, 'image'); // keeps the chips' checked state in sync with the store
  root.classList.add('is-vf');
  const shade = document.createElement('div');
  shade.className = 'vf-shade';
  const dim = document.createElement('div');
  dim.className = 'vf-dim';
  stage.prepend(canvas, shade, dim);
  stage.append(roll);
  vf = createViewfinder(stage);
  if (rollLine) rollLine.hidden = false;
  if (hint) {
    hint.textContent = (vf.fine ? hint.dataset.desktop : hint.dataset.mobile) ?? '';
    hint.hidden = false;
  }
  stage.addEventListener('ak:vf-move', onVfMove);
  stage.addEventListener('click', takeShot);
  saveBtn?.addEventListener('click', onSave);
  if (saveBtn) saveBtn.hidden = false;
  root.addEventListener('click', onChipClick, true);
  root.addEventListener('keydown', onChipKey, true);
  resize();
  gsap.registerPlugin(ScrollTrigger);
  tween = gsap.to(proxy, {
    p: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
      invalidateOnRefresh: true,
      onToggle: (self) => {
        active = self.isActive;
        if (active) lastHour = -1;
        overlays(progress);
      },
    },
    onUpdate: () => {
      progress = proxy.p;
      draw();
      overlays(progress);
    },
  });
  st = tween.scrollTrigger ?? null;
  draw();
  overlays(0);
  requestAnimationFrame(() => canvas.classList.add('is-ready'));
  ScrollTrigger.refresh();

  const onResize = () => {
    resize();
    draw();
  };
  window.addEventListener('resize', onResize);

  const teardown = () => {
    alive = false;
    cancelAnimationFrame(raf);
    tween?.scrollTrigger?.kill();
    tween?.kill();
    st = null;
    vf?.destroy();
    vf = null;
    stage.removeEventListener('ak:vf-move', onVfMove);
    stage.removeEventListener('click', takeShot);
    root.removeEventListener('click', onChipClick, true);
    root.removeEventListener('keydown', onChipKey, true);
    window.removeEventListener('resize', onResize);
    canvas.remove();
    shade.remove();
    dim.remove();
    roll.remove();
    root.classList.remove('is-vf');
    if (hint) hint.hidden = true;
    if (rollLine) rollLine.hidden = true;
    saveBtn?.removeEventListener('click', onSave);
    if (saveBtn) saveBtn.hidden = true;
    for (const el of [word, rollLine, chips, ...frames.map((f) => f.caption)]) {
      if (!el) continue;
      el.style.opacity = '';
      el.style.transform = '';
      el.style.visibility = '';
    }
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    teardown();
    ScrollTrigger.refresh();
  });

  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__akImage = {
      render: (p: number) => {
        progress = p;
        draw();
        overlays(p);
      },
      state,
      st: () => st && { start: st.start, end: st.end },
      loaded: () => frames.filter((f) => f.tex).length,
      shots: () => shots,
    };
  }
  void head;

  return () => {
    teardown();
    staticCleanup();
    for (const f of frames) if (f.tex) gl.deleteTexture(f.tex);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
