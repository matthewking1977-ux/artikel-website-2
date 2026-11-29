/**
 * Shared sound state and the Web Audio engine (docs/02 §4, docs/04 §3).
 *  - Off by default; the setting lives in localStorage 'ak:sound'. Nothing plays before a user
 *    gesture: enable() runs inside a click, and a page loaded with sound on waits for the next
 *    pointerdown / keydown before it starts.
 *  - Music plays only on pages with hour tracks ([data-ak-audio] elements, the home page). One
 *    looping <audio> per hour, routed through Web Audio: tracks → mix → analyser, mix → duck →
 *    master (0.5) → speakers. Track changes are 2.5 s equal-power crossfades and follow the shared
 *    hour store, so Image and Stay move the music too.
 *  - Ducked −12 dB outside the Sound chapter (the Sound module calls setDucked). The tab hidden
 *    suspends everything; visible again resumes, if sound is on. Leaving the page fades out 1.2 s.
 *  - Shutter and door one-shots are synthesised and play only when sound is on.
 */
import { getHour, onHour, type Hour } from './hour';

const KEY = 'ak:sound';
const VOLUME = 0.5;
const XFADE = 2.5;
const DUCK = 0.25; // −12 dB

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}
function store(v: boolean) {
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off');
  } catch {
    /* private mode */
  }
}

let on = read();
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let duckGain: GainNode | null = null;
let mix: GainNode | null = null;
let an: AnalyserNode | null = null;
let ducked = true;
let current: Hour | null = null;
let armed = false;

type Track = { el: HTMLAudioElement; gain: GainNode };
const tracks = new Map<Hour, Track>();

function emit() {
  document.dispatchEvent(new CustomEvent('ak:sound', { detail: { on } }));
}

function sources(): Map<Hour, string> {
  const m = new Map<Hour, string>();
  for (const el of document.querySelectorAll<HTMLElement>('[data-ak-audio][data-ak-hour]'))
    m.set(el.dataset.akHour as Hour, el.dataset.akAudio!);
  return m;
}
const hasMusic = () => sources().size > 0;

function ext(): string {
  const a = document.createElement('audio');
  return a.canPlayType('audio/ogg; codecs=opus') ? '.opus' : '.m4a';
}

function graph(): AudioContext {
  if (ctx) return ctx;
  ctx = new AudioContext({ latencyHint: 'playback' });
  master = ctx.createGain();
  master.gain.value = 0;
  duckGain = ctx.createGain();
  duckGain.gain.value = ducked ? DUCK : 1;
  mix = ctx.createGain();
  an = ctx.createAnalyser();
  an.fftSize = 2048;
  an.smoothingTimeConstant = 0.6;
  mix.connect(an);
  mix.connect(duckGain).connect(master).connect(ctx.destination);
  return ctx;
}

function track(h: Hour): Track | null {
  const t = tracks.get(h);
  if (t) return t;
  const src = sources().get(h);
  if (!src || !ctx || !mix) return null;
  const el = new Audio();
  el.src = src + ext();
  el.loop = true;
  el.preload = 'auto';
  el.crossOrigin = 'anonymous';
  const gain = ctx.createGain();
  gain.gain.value = 0;
  ctx.createMediaElementSource(el).connect(gain).connect(mix);
  const n = { el, gain };
  tracks.set(h, n);
  return n;
}

/** Equal-power curve from a to b (gain values), over `dur` seconds from now. */
function ramp(g: AudioParam, to: number, dur: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const from = g.value;
  const N = 64;
  const c = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1);
    // cos/sin pair: from→0 follows cos, 0→to follows sin; the general case blends both
    c[i] = from * Math.cos((x * Math.PI) / 2) + to * Math.sin((x * Math.PI) / 2);
  }
  g.cancelScheduledValues(t);
  g.setValueAtTime(from, t);
  g.setValueCurveAtTime(c, t, dur);
}

function linear(g: AudioParam, to: number, dur: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(to, t + dur);
}

const stopTimers = new Map<Hour, number>();
function play(h: Hour, fade = XFADE) {
  if (!ctx || !master) return;
  const next = track(h);
  if (!next) return;
  if (current === h && !next.el.paused) return;
  const prev = current && current !== h ? tracks.get(current) : null;
  current = h;
  clearTimeout(stopTimers.get(h));
  void next.el.play().catch(() => undefined);
  ramp(next.gain.gain, 1, fade);
  if (prev) {
    const ph = [...tracks.entries()].find(([, t]) => t === prev)?.[0];
    ramp(prev.gain.gain, 0, fade);
    if (ph)
      stopTimers.set(
        ph,
        window.setTimeout(() => current !== ph && prev.el.pause(), fade * 1000 + 100),
      );
  }
}

/** Start the music (inside a user gesture). */
function start() {
  if (!on || !hasMusic()) return;
  try {
    const c = graph();
    if (c.state === 'suspended') void c.resume();
    play(getHour(), current ? XFADE : 0.05);
    linear(master!.gain, VOLUME, 1.2);
  } catch (err) {
    console.error('[ak] audio', err);
  }
}

function stop(dur = 0.8) {
  if (!ctx || !master) return;
  linear(master.gain, 0, dur);
  window.setTimeout(
    () => {
      if (on) return;
      for (const t of tracks.values()) t.el.pause();
    },
    dur * 1000 + 100,
  );
}

// A page loaded with sound on waits for the next gesture (browser autoplay rules).
function arm() {
  if (armed || !on || !hasMusic()) return;
  armed = true;
  const go = () => {
    armed = false;
    window.removeEventListener('pointerdown', go, true);
    window.removeEventListener('keydown', go, true);
    if (on) start();
  };
  window.addEventListener('pointerdown', go, true);
  window.addEventListener('keydown', go, true);
}

export function isOn(): boolean {
  return on;
}

/** Must be called inside a user gesture. */
export async function enable(): Promise<void> {
  on = true;
  store(true);
  emit();
  start();
}

export function disable(): void {
  on = false;
  store(false);
  emit();
  stop();
}

/** Play an hour's track (the hour store calls this too). Silent while sound is off. */
export function playHour(h: Hour): void {
  if (on && ctx && ctx.state === 'running') play(h);
}

/** Duck the music −12 dB (outside the Sound chapter) or bring it back up. */
export function setDucked(d: boolean): void {
  ducked = d;
  if (duckGain) linear(duckGain.gain, d ? DUCK : 1, 0.8);
}

/** The analyser on the music (pre-duck), or null before sound has started. */
export function analyser(): AnalyserNode | null {
  return on && ctx && ctx.state === 'running' ? an : null;
}

export function currentHour(): Hour | null {
  return current;
}

// ---- one-shots ----
function noiseClick(at: number, gain: number, dur: number, freq: number, q = 1.2) {
  const c = graph();
  const len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(bp).connect(g).connect(c.destination);
  src.start(c.currentTime + at);
}

/** A camera shutter, synthesised. Plays only when sound is on; call it from a user gesture. */
export function shutter(): void {
  if (!on) return;
  try {
    const c = graph();
    if (c.state === 'suspended') void c.resume();
    noiseClick(0, 0.35, 0.03, 3200); // first curtain
    noiseClick(0.055, 0.28, 0.04, 2200); // second curtain
  } catch {
    /* no Web Audio: silent */
  }
}

/** A heavy door: a low thud and a latch. Plays only when sound is on. */
export function door(): void {
  if (!on) return;
  try {
    const c = graph();
    if (c.state === 'suspended') void c.resume();
    noiseClick(0, 0.5, 0.35, 140, 0.8);
    noiseClick(0.02, 0.18, 0.06, 1800, 2);
  } catch {
    /* silent */
  }
}

// ---- page lifecycle ----
function onVisibility() {
  if (!ctx) return;
  if (document.hidden) {
    for (const t of tracks.values()) t.el.pause();
    void ctx.suspend();
  } else if (on) {
    void ctx.resume().then(() => {
      const t = current && tracks.get(current);
      if (t) void t.el.play().catch(() => undefined);
    });
  }
}

/** Leaving the page by a link: fade out over 1.2 s (the page goes after a short beat). */
function onLinkClick(e: MouseEvent) {
  if (!on || !ctx || ctx.state !== 'running' || e.defaultPrevented) return;
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return;
  e.preventDefault();
  linear(master!.gain, 0, 1.2);
  window.setTimeout(() => (location.href = url.href), 450);
}

let booted = false;
function bootEngine() {
  if (booted) return;
  booted = true;
  onHour(({ hour }) => playHour(hour));
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('click', onLinkClick);
  window.addEventListener('pageshow', (e) => {
    // back from another page (bfcache): wait for a gesture again
    if (e.persisted && on && ctx) {
      void ctx.suspend();
      arm();
    }
  });
  arm();
}

/** Wire every [data-ak-sound-toggle] (nav pill, menu pill, Sound dial) to the store. */
export function bindSoundToggles(root: ParentNode = document): () => void {
  bootEngine();
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-ak-sound-toggle]'));
  const sync = () => {
    for (const b of buttons) {
      b.setAttribute('aria-pressed', String(on));
      const label = b.querySelector<HTMLElement>('[data-on]');
      if (label) label.textContent = (on ? label.dataset.on : label.dataset.off) ?? '';
    }
  };
  const click = () => (on ? disable() : void enable());
  buttons.forEach((b) => b.addEventListener('click', click));
  document.addEventListener('ak:sound', sync);
  sync();
  return () => {
    buttons.forEach((b) => b.removeEventListener('click', click));
    document.removeEventListener('ak:sound', sync);
  };
}
