/**
 * 03 · Sound, "The plate" (docs/04 §3).
 *  - The live GPU Chladni plate (./plate). Sound off: each hour rests on its own mode
 *    (data-ak-plate-mode on the still plates) and drifts to a neighbouring mode every 9 s.
 *    Sound on: the analyser drives it. The spectral centroid picks one of 12 modes, RMS sets
 *    the jitter, and onsets (spectral flux spikes) kick the grains.
 *  - The track list is the hour selector (hourView); the active track shows a 24-bar spectrum.
 *  - The music is ducked −12 dB unless this chapter is on screen.
 * Reduced motion keeps the pre-rendered still plates; sound still works (the engine and the dial
 * are wired in main.ts). No WebGL2 / float targets: the stills too.
 */
import { hourView } from '../../ui/hour-view';
import { analyser, isOn, setDucked } from '../../stores/sound';
import { getHour, onHour, type Hour } from '../../stores/hour';
import { createPlate, type Mode, type Plate } from './plate';

const MODES: Mode[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [2, 5],
  [3, 5],
  [4, 5],
  [3, 7],
  [5, 6],
  [5, 7],
  [6, 7],
];
const DRIFT = 9;

function neighbours([n, m]: Mode): Mode[] {
  const out: Mode[] = [[n, m]];
  const add = (a: number, b: number) => {
    if (a > 0 && b > 0 && a !== b && !out.some(([x, y]) => x === a && y === b)) out.push([a, b]);
  };
  add(n, m + 1);
  add(n + 1, m + 1);
  add(n + 1, m);
  return out.slice(0, 3);
}

export function init(root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [hourView(root, 'sound')];

  // ducking: the music comes up only while the chapter is on screen
  const io = new IntersectionObserver(
    ([e]) => {
      setDucked(!(e.intersectionRatio > 0.35));
    },
    { threshold: [0, 0.35, 0.6] },
  );
  io.observe(root);
  cleanups.push(() => {
    io.disconnect();
    setDucked(true);
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plateEl = root.querySelector<HTMLElement>('.plate');
  if (reduced || !plateEl) return () => cleanups.forEach((c) => c());

  const modeOf = (h: Hour): Mode => {
    const img = plateEl.querySelector<HTMLElement>(`.plate__img[data-ak-hour="${h}"]`);
    const v = (img?.dataset.akPlateMode ?? '1,2').split(',').map(Number);
    return [v[0], v[1]];
  };

  const canvas = document.createElement('canvas');
  canvas.className = 'plate__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  plateEl.prepend(canvas);
  const lite = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4;
  const plate: Plate | null = createPlate(canvas, lite ? 'lite' : 'full', modeOf(getHour()));
  if (!plate) {
    canvas.remove();
    return () => cleanups.forEach((c) => c());
  }
  plateEl.classList.add('is-live');

  // ---- resting modes per hour ----
  let rest = neighbours(modeOf(getHour()));
  let restI = 0;
  let restT = 0;
  cleanups.push(
    onHour(({ hour }) => {
      rest = neighbours(modeOf(hour));
      restI = 0;
      restT = 0;
      if (!analyser()) plate.setMode(rest[0], 0.6);
    }),
  );

  // ---- spectrum bars in the active track ----
  const bars = () =>
    Array.from(root.querySelectorAll<HTMLElement>('.track[aria-checked="true"] .track__spectrum i'));
  let barEls = bars();
  cleanups.push(onHour(() => requestAnimationFrame(() => (barEls = bars()))));

  // ---- analysis state ----
  let freq: Uint8Array<ArrayBuffer> | null = null;
  let time: Uint8Array<ArrayBuffer> | null = null;
  let prev: Float32Array | null = null;
  let fluxAvg = 0;
  let lastOnset = 0;
  let cand = -1,
    candT = 0,
    lastChange = 0;
  let now = 0;
  let cMean = 0;
  let cFast = 0;
  const dbg = { c: 0, mean: 0, rms: 0, onsets: 0 };
  const baseIndex = () => {
    const [n, m] = modeOf(getHour());
    const i = MODES.findIndex(([a, b]) => a === n && b === m);
    return i < 0 ? 5 : i;
  };
  let hourAt = 0;
  cleanups.push(
    onHour(() => {
      cMean = cFast = 0;
      hourAt = now;
    }),
  );

  const listen = (an: AnalyserNode, dt: number) => {
    if (!freq || freq.length !== an.frequencyBinCount) {
      freq = new Uint8Array(an.frequencyBinCount);
      time = new Uint8Array(an.fftSize);
      prev = new Float32Array(an.frequencyBinCount);
    }
    an.getByteFrequencyData(freq);
    an.getByteTimeDomainData(time!);
    const binHz = an.context.sampleRate / an.fftSize;
    let num = 0,
      den = 0,
      flux = 0;
    const top = Math.min(freq.length, Math.ceil(8000 / binHz));
    for (let i = 1; i < top; i++) {
      const a = freq[i] / 255;
      const pw = a * a * a; // byte data is in dB: cube it so the centroid follows the peaks
      num += i * binHz * pw;
      den += pw;
      flux += Math.max(0, a - prev![i]);
      prev![i] = a;
    }
    let rms = 0;
    for (let i = 0; i < time!.length; i++) {
      const v = (time![i] - 128) / 128;
      rms += v * v;
    }
    rms = Math.sqrt(rms / time!.length);
    // loud passages shake the plate
    plate.setJitter(0.0035 + Math.min(0.03, rms * 0.09));
    // onsets: a spike in spectral flux over its running average
    fluxAvg += (flux - fluxAvg) * Math.min(1, dt * 2.5);
    if (flux > fluxAvg * 2 && flux > 3 && now - lastOnset > 0.45) {
      lastOnset = now;
      dbg.onsets++;
      plate.kick(0.35 + Math.min(0.5, (flux / Math.max(1, fluxAvg) - 2) * 0.2));
    }
    // brightness picks the mode: the hour's own mode is the centre of a 12-mode scale, and the
    // track moves up or down that scale as it gets brighter or darker than its own average
    if (den > 0.02) {
      const raw = num / den;
      cFast = cFast ? cFast + (raw - cFast) * Math.min(1, dt * 2.5) : raw;
      const c = cFast;
      cMean = cMean ? cMean + (c - cMean) * Math.min(1, dt * (now - hourAt < 4 ? 1.5 : 0.4)) : c;
      const base = baseIndex();
      const off = Math.max(-3, Math.min(3, Math.round(Math.log2(c / cMean) * 9)));
      const idx = Math.max(0, Math.min(MODES.length - 1, base + off));
      dbg.c = c;
      dbg.mean = cMean;
      dbg.rms = rms;
      if (idx !== cand) {
        cand = idx;
        candT = 0;
      } else candT += dt;
      const [n, m] = plate.mode();
      const want = MODES[cand];
      if (candT > 0.6 && now - lastChange > 2.5 && (want[0] !== n || want[1] !== m)) {
        lastChange = now;
        plate.setMode(want, 0.5);
      }
    }
    // the active track's spectrum: 24 log-spaced bands
    if (barEls.length) {
      const lo = Math.log(60),
        hi = Math.log(9000);
      for (let b = 0; b < barEls.length; b++) {
        const f0 = Math.exp(lo + ((hi - lo) * b) / barEls.length);
        const f1 = Math.exp(lo + ((hi - lo) * (b + 1)) / barEls.length);
        let v = 0,
          k = 0;
        for (let i = Math.floor(f0 / binHz); i <= Math.ceil(f1 / binHz) && i < freq.length; i++, k++)
          v += freq[i];
        barEls[b].style.transform = `scaleY(${(1 + ((k ? v / k : 0) / 255) * 8).toFixed(2)})`;
      }
    }
  };

  const quiet = (dt: number) => {
    plate.setJitter(0.0035);
    restT += dt;
    if (restT > DRIFT) {
      restT = 0;
      restI = (restI + 1) % rest.length;
      plate.setMode(rest[restI], 0.25);
    }
    for (const b of barEls) if (b.style.transform) b.style.transform = '';
  };

  // ---- loop: only while the plate is near the screen and the tab is visible ----
  let raf = 0;
  let last = 0;
  let near = false;
  const loop = (t: number) => {
    raf = 0;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 1 / 60;
    last = t;
    now += dt;
    const an = isOn() ? analyser() : null;
    if (an) listen(an, dt);
    else quiet(dt);
    plate.frame(dt);
    if (near && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const run = () => {
    if (!raf && near && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  };
  const io2 = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
      run();
    },
    { rootMargin: '25% 0px' },
  );
  io2.observe(plateEl);
  const onVis = () => run();
  document.addEventListener('visibilitychange', onVis);
  const onResize = () => plate.resize();
  window.addEventListener('resize', onResize);
  canvas.addEventListener('webglcontextlost', () => {
    plateEl.classList.remove('is-live');
    canvas.remove();
  });
  requestAnimationFrame(() => canvas.classList.add('is-ready'));

  if (import.meta.env.DEV)
    (window as unknown as Record<string, unknown>).__akPlate = {
      plate,
      mode: () => plate.mode(),
      dbg,
      step: (n: number) => {
        for (let i = 0; i < n; i++) plate.frame(1 / 60);
      },
    };

  cleanups.push(() => {
    cancelAnimationFrame(raf);
    io2.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('resize', onResize);
    plate.destroy();
    canvas.remove();
    plateEl.classList.remove('is-live');
  });
  return () => cleanups.forEach((c) => c());
}
