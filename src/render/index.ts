import { renderHome } from './home';
import { renderExhibition } from './exhibition';
import { renderAbout } from './about';
import { renderShowcase } from './showcase';

/** Entry point for the Vite render plugin (vite.config.ts). Returns the whole <body>. */
export function renderPage(name: string): string {
  if (name === 'home') return renderHome();
  if (name === 'exhibition') return renderExhibition();
  if (name === 'about') return renderAbout();
  if (name.startsWith('showcase')) return renderShowcase(name.slice('showcase'.length + 1));
  throw new Error(`Unknown page "${name}"`);
}
