/** Small page behaviours that don't warrant a module. */

/** Copy-to-clipboard buttons (About: the email address). */
export function initCopy(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-ak-copy]').forEach((b) => {
    const original = b.textContent;
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.akCopy ?? '');
        b.textContent = b.dataset.copied ?? original;
        setTimeout(() => (b.textContent = original), 2000);
      } catch {
        /* clipboard blocked: the address is selectable text anyway */
      }
    });
  });
}

/**
 * Reserve side sheet (exhibition). The sheet opens with :target, so it works without JS.
 * With JS: prefill the hidden print fields, move focus in, close on Esc.
 */
export function initReserveSheet(): void {
  const sheet = document.getElementById('reserve');
  if (!sheet) return;
  const title = sheet.querySelector<HTMLInputElement>('[name=print_title]');
  const number = sheet.querySelector<HTMLInputElement>('[name=print_number]');
  const label = sheet.querySelector<HTMLElement>('[data-ak-reserve-label]');
  let opener: HTMLElement | null = null;

  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-ak-reserve]');
    if (!a) return;
    const p = a.closest<HTMLElement>('[data-ak-print]');
    if (!p) return;
    opener = a;
    const n = String(p.dataset.akNumber ?? '').padStart(2, '0');
    if (title) title.value = p.dataset.akTitle ?? '';
    if (number) number.value = p.dataset.akNumber ?? '';
    if (label) label.textContent = `${n} / 30 · ${p.dataset.akTitle ?? ''}`;
  });
  const onHash = () => {
    if (location.hash === '#reserve') {
      document.body.style.overflow = 'hidden';
      sheet.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
      sheet.querySelector<HTMLElement>('h2')?.focus();
    } else {
      document.body.style.overflow = '';
      opener?.focus({ preventScroll: true });
    }
  };
  window.addEventListener('hashchange', onHash);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && location.hash === '#reserve') location.hash = 'prints';
  });
  if (location.hash === '#reserve') onHash();
}
