import images from './images.json';

type ImageEntry = {
  width: number;
  height: number;
  widths: number[];
  base: string;
  lqip: string;
  dominant: string;
};
const manifest = images as Record<string, ImageEntry>;

/** Escape text for HTML. */
export function esc(s: string | number): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Escape, then turn `*phrase*` into the one italic emphasis allowed per display line. */
export function em(s: string): string {
  return esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

/** Strip the emphasis markers (for aria-labels, alt text and meta). */
export function plain(s: string): string {
  return s.replace(/\*/g, '');
}

/** True if a CMS value is still a placeholder. */
export function isTbc(v: unknown): boolean {
  return typeof v !== 'string' || v.trim() === '' || v.includes('[TBC');
}

/** A visible placeholder, styled so it can't be mistaken for final copy. */
export function tbc(what: string): string {
  return `<span class="tbc">[TBC: ${esc(what)}]</span>`;
}

/** Keep `[TBC…]` strings from content JSON visibly marked. */
export function cms(v: string | undefined): string {
  if (v === undefined || v === '') return tbc('missing');
  return v.includes('[TBC') ? `<span class="tbc">${esc(v)}</span>` : esc(v);
}

/** A link href from CMS, falling back to '#' while the URL is TBC. */
export function href(v: string | undefined): string {
  return isTbc(v) ? '#' : esc(v as string);
}

export function attrs(a: Record<string, string | number | boolean | undefined | null>): string {
  return Object.entries(a)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v as string | number)}"`))
    .join('');
}

export type PictureOpts = {
  alt: string;
  sizes?: string;
  eager?: boolean;
  priority?: boolean;
  className?: string;
  position?: string;
  extra?: Record<string, string | number | boolean | undefined>;
};

export function imageInfo(key: string): ImageEntry {
  const e = manifest[key];
  if (!e) throw new Error(`Image "${key}" is not in src/render/images.json. Run npm run images.`);
  return e;
}

/**
 * Responsive <picture> for an image from the pipeline (scripts/images.mjs).
 * `key` is the path under public/assets/ref without the extension, e.g. "image/image-01-dawn".
 */
export function picture(key: string, o: PictureOpts): string {
  const e = imageInfo(key);
  const set = (ext: string) => e.widths.map((w) => `${e.base}/${w}.${ext} ${w}w`).join(', ');
  const fallbackW = e.widths.find((w) => w >= 1280) ?? e.widths.at(-1);
  const sizes = o.sizes ?? '100vw';
  const style = [
    `background-image:url(${e.lqip})`,
    `background-color:${e.dominant}`,
    o.position ? `object-position:${o.position}` : '',
  ]
    .filter(Boolean)
    .join(';');
  return `<picture${o.className ? ` class="${esc(o.className)}"` : ''}>
<source type="image/avif" srcset="${set('avif')}" sizes="${esc(sizes)}">
<source type="image/webp" srcset="${set('webp')}" sizes="${esc(sizes)}">
<img src="${e.base}/${fallbackW}.jpg" srcset="${set('jpg')}" sizes="${esc(sizes)}"${attrs({
    alt: o.alt,
    width: e.width,
    height: e.height,
    loading: o.eager || o.priority ? 'eager' : 'lazy',
    decoding: o.priority ? 'sync' : 'async',
    fetchpriority: o.priority ? 'high' : undefined,
    style,
    ...o.extra,
  })}>
</picture>`;
}

/** Path of one rendition, for CSS backgrounds and data-ak-src. */
export function imageSrc(key: string, width = 1920, ext: 'jpg' | 'webp' | 'avif' = 'webp'): string {
  const e = imageInfo(key);
  const w = e.widths.find((x) => x >= width) ?? e.widths.at(-1);
  return `${e.base}/${w}.${ext}`;
}

/** Map a /assets/ref/... path from content JSON to a manifest key. */
export function refKey(src: string): string {
  return src.replace(/^\/assets\/ref\//, '').replace(/\.[^.]+$/, '');
}

/**
 * Tone-only placeholder for imagery we don't have yet (Pattie's prints, event images,
 * thumbnails). Never a stand-in photo of a person (docs/05, Q3).
 */
export function tone(label: string, o: { ratio?: string; tone?: number; className?: string } = {}): string {
  const t = o.tone ?? 0;
  return `<div class="tone${o.className ? ` ${esc(o.className)}` : ''}" style="--ratio:${o.ratio ?? '4/5'};--tone:${t}" role="img" aria-label="${esc(
    `Placeholder: ${label}`,
  )}"><span class="tone__label">${tbc(label)}</span></div>`;
}
