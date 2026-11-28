import { getHour, HOURS, onHour, setHour, type Hour, type HourSource } from '../stores/hour';

/**
 * Static hour selector used by the Image, Sound and Stay chapters in their still layouts
 * (and permanently under reduced motion). Reads everything from the DOM:
 *  - [data-ak-hour-select] radio groups whose [role=radio][data-ak-hour] children pick an hour
 *  - any other [data-ak-hour] element inside root is a panel; the active one gets [data-active]
 * It follows the shared hour store both ways, so all chapters keep the same hotel day.
 */
export function hourView(
  root: HTMLElement,
  source: HourSource,
  onChange?: (h: Hour, panels: HTMLElement[]) => void,
): () => void {
  const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-ak-hour-select]'));
  const radios = groups.flatMap((g) =>
    Array.from(g.querySelectorAll<HTMLElement>('[role=radio][data-ak-hour]')),
  );
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-ak-hour]')).filter(
    (el) => !radios.includes(el),
  );

  const apply = (h: Hour) => {
    for (const r of radios) {
      const on = r.dataset.akHour === h;
      r.setAttribute('aria-checked', String(on));
      r.tabIndex = on ? 0 : -1;
    }
    for (const p of panels) p.toggleAttribute('data-active', p.dataset.akHour === h);
    root.dataset.akActiveHour = h;
    onChange?.(
      h,
      panels.filter((p) => p.dataset.akHour === h),
    );
  };

  const choose = (h: Hour) => setHour(h, source === 'init' ? 'user' : source);

  const onClick = (e: Event) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-ak-hour]');
    if (!t || !root.contains(t)) return;
    // radios, or a non-active panel that is clickable (the Image contact strip)
    if (radios.includes(t) || (t.matches('.frame') && !t.hasAttribute('data-active')))
      choose(t.dataset.akHour as Hour);
  };

  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (!radios.includes(t)) return;
    const group = Array.from(
      t.closest('[data-ak-hour-select]')!.querySelectorAll<HTMLElement>('[role=radio]'),
    );
    const i = group.indexOf(t);
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % group.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + group.length) % group.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = group.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const h = group[next].dataset.akHour as Hour;
    choose(h);
    group[next].focus();
  };

  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  const off = onHour(({ hour }) => apply(hour));
  apply(getHour());

  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('keydown', onKey);
    off();
  };
}

export { HOURS };
