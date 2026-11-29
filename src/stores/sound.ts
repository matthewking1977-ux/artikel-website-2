/**
 * Shared sound state (docs/02 §4).
 * PHASE 0 STUB: keeps the on/off state (localStorage 'ak:sound', default off) and keeps every
 * sound control in sync, but plays nothing. Phase 3 adds the Web Audio engine behind the same API
 * (gesture unlock, 2.5 s equal-power crossfades, ducking, visibility suspend, analyser).
 */
import type { Hour } from './hour';

const KEY = 'ak:sound';

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

let on = read();

function emit() {
  document.dispatchEvent(new CustomEvent('ak:sound', { detail: { on } }));
}

export function isOn(): boolean {
  return on;
}

/** Must be called inside a user gesture (Phase 3 creates the AudioContext here). */
export async function enable(): Promise<void> {
  on = true;
  try {
    localStorage.setItem(KEY, 'on');
  } catch {
    /* private mode */
  }
  emit();
}

export function disable(): void {
  on = false;
  try {
    localStorage.setItem(KEY, 'off');
  } catch {
    /* private mode */
  }
  emit();
}

export function playHour(_h: Hour): void {
  /* Phase 3 */
}
export function setDucked(_d: boolean): void {
  /* Phase 3 */
}
let sfxCtx: AudioContext | null = null;
/**
 * A camera shutter, synthesised (no audio files are supplied yet: /audio/sfx/shutter replaces it
 * in Phase 3). Plays only when sound is on; call it from a user gesture.
 */
export function shutter(): void {
  if (!on) return;
  try {
    sfxCtx ??= new AudioContext();
    const ctx = sfxCtx;
    if (ctx.state === 'suspended') void ctx.resume();
    const click = (at: number, gain: number, dur: number, freq: number) => {
      const len = Math.ceil(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(ctx.currentTime + at);
    };
    click(0, 0.35, 0.03, 3200); // first curtain
    click(0.055, 0.28, 0.04, 2200); // second curtain
  } catch {
    /* no Web Audio: silent */
  }
}

export function analyser(): AnalyserNode | null {
  return null;
}

/** Wire every [data-ak-sound-toggle] (nav pill, menu pill, Sound dial) to the store. */
export function bindSoundToggles(root: ParentNode = document): () => void {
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
