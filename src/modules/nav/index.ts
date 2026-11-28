/**
 * Nav (docs/03 §6): theme follows the section under it (transparent over dark chapters,
 * bone over daylight), the active chapter is underlined in copper, and the mobile menu.
 */
export function init(root: HTMLElement): () => void {
  const menu = document.getElementById('menu');
  const btn = root.querySelector<HTMLButtonElement>('.nav__menu-btn');
  const label = btn?.querySelector<HTMLElement>('.nav__menu-label');
  const cleanups: Array<() => void> = [];

  // Theme: look at what's under the nav bar
  let raf = 0;
  const update = () => {
    raf = 0;
    if (document.body.classList.contains('menu-open')) return;
    const y = root.offsetHeight / 2;
    const under = document
      .elementsFromPoint(window.innerWidth / 2, y)
      .map((el) => el.closest<HTMLElement>('[data-theme]'))
      .find((el) => el && el !== root && !root.contains(el) && el.id !== 'menu');
    const theme =
      under?.dataset.theme === 'bone' ? 'bone' : under?.dataset.theme === 'racing' ? 'racing' : 'dark';
    if (root.dataset.theme !== theme) root.dataset.theme = theme;
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  cleanups.push(() => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
  });
  update();

  // Active chapter underline
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-ak-nav]'));
  const sections = links
    .map((a) => document.getElementById(a.dataset.akNav!))
    .filter((s): s is HTMLElement => !!s);
  if (sections.length) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          for (const a of links) a.classList.toggle('is-active', a.dataset.akNav === e.target.id);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    const clear = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) links.forEach((a) => a.classList.remove('is-active'));
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    const after = document.getElementById('checkin');
    const before = document.getElementById('top');
    if (after) clear.observe(after);
    if (before) clear.observe(before);
    cleanups.push(() => {
      io.disconnect();
      clear.disconnect();
    });
  }

  // Mobile menu
  if (menu && btn) {
    const setOpen = (open: boolean) => {
      btn.setAttribute('aria-expanded', String(open));
      menu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
      if (label) label.textContent = (open ? label.dataset.close : label.dataset.open) ?? '';
      root.dataset.theme = open ? 'racing' : root.dataset.theme;
      if (open) menu.querySelector<HTMLElement>('a')?.focus();
      else update();
    };
    const toggle = () => setOpen(Boolean(menu.hidden));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !menu.hidden) {
        setOpen(false);
        btn.focus();
      }
    };
    const onMenuClick = (e: Event) => {
      if ((e.target as HTMLElement).closest('a')) setOpen(false);
    };
    btn.addEventListener('click', toggle);
    document.addEventListener('keydown', onKey);
    menu.addEventListener('click', onMenuClick);
    cleanups.push(() => {
      btn.removeEventListener('click', toggle);
      document.removeEventListener('keydown', onKey);
      menu.removeEventListener('click', onMenuClick);
    });
  }

  return () => cleanups.forEach((f) => f());
}
