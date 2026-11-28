/**
 * Form behaviour for every [data-ak-form] (check-in card, newsletter, reserve, VIP).
 * Plain-language inline errors (docs/07 form.error.*), then a STUBBED submit: in the prototype
 * nothing is sent (the payload is logged). In production these are native Webflow forms with
 * the same names and field names (docs/08), and they also work with JS off.
 */
const MSG = {
  required: "We'll need this to get back to you.",
  email: "That email doesn't look quite right.",
};

function regNo(): string {
  try {
    let n = sessionStorage.getItem('ak:regno');
    if (!n) {
      n = String(Math.floor(1000 + Math.random() * 9000));
      sessionStorage.setItem('ak:regno', n);
    }
    return n;
  } catch {
    return String(Math.floor(1000 + Math.random() * 9000));
  }
}

function setError(input: HTMLInputElement | HTMLTextAreaElement, msg: string) {
  const err = input.closest('.field')?.querySelector<HTMLElement>('[data-ak-error]');
  if (!err) return;
  if (msg) {
    err.textContent = msg;
    err.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', err.id);
  } else {
    err.hidden = true;
    err.textContent = '';
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
}

function validate(input: HTMLInputElement | HTMLTextAreaElement): boolean {
  const v = input.value.trim();
  if (input.required && !v) {
    setError(input, MSG.required);
    return false;
  }
  if (input.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
    setError(input, MSG.email);
    return false;
  }
  setError(input, '');
  return true;
}

export function initForms(): void {
  const n = regNo();
  document.querySelectorAll('[data-ak-regno]').forEach((el) => (el.textContent = n));

  document.querySelectorAll<HTMLFormElement>('form[data-ak-form]').forEach((form) => {
    const inputs = () =>
      Array.from(
        form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          '.field input:not([type=checkbox]):not([type=radio]), .field textarea',
        ),
      );

    form.addEventListener('focusout', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.matches?.('input, textarea') && t.getAttribute('aria-invalid') === 'true') validate(t);
    });
    form.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.getAttribute('aria-invalid') === 'true') validate(t);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = inputs().filter((i) => !validate(i));
      if (bad.length) {
        bad[0].focus();
        return;
      }
      const btn = form.querySelector<HTMLButtonElement>('[type=submit]');
      if (btn) btn.disabled = true;
      const data = Object.fromEntries(
        Array.from(new FormData(form).keys()).map((k) => [k, new FormData(form).getAll(k).join(', ')]),
      );
      console.info(`[ak:form stub] ${form.name}`, data);
      await new Promise((r) => setTimeout(r, 500));

      const card = form.closest<HTMLElement>('[data-ak-regcard]');
      if (card) {
        const back = card.querySelector<HTMLElement>('[data-ak-form-success]');
        if (back) back.hidden = false;
        requestAnimationFrame(() => card.classList.add('is-flipped'));
        form.setAttribute('aria-hidden', 'true');
        form.inert = true;
        setTimeout(() => back?.focus({ preventScroll: true }), 950);
        return;
      }
      const ok = form.querySelector<HTMLElement>('[data-ak-form-success]');
      Array.from(form.children).forEach((c) => {
        if (c !== ok) (c as HTMLElement).hidden = true;
      });
      if (ok) {
        ok.hidden = false;
        ok.focus({ preventScroll: true });
      }
    });
  });
}
