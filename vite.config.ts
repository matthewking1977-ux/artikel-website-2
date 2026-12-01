import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import { resolve } from 'node:path';

/**
 * Prototype render layer (docs/02 §1).
 * Each HTML page holds a `<!--ak:render:<page>-->` placeholder. At dev and build time
 * it's replaced with the full static markup from src/render, built from /content/*.json.
 * The result is plain HTML that works with JS off. In Webflow, the Designer and CMS
 * replace this whole layer; the modules only ever read the DOM.
 */
function akRender(): Plugin {
  let server: ViteDevServer | undefined;
  return {
    name: 'ak-render',
    configureServer(s) {
      server = s;
      // Stub form endpoint so forms also work with JS off in the prototype.
      // Production uses native Webflow forms with the same field names (docs/08).
      s.middlewares.use('/api/forms', (req, res, next) => {
        if (req.method !== 'POST') return next();
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => {
          const form = (req.url ?? '').replace(/^\//, '');
          console.info(`[ak:form] ${form}`, Object.fromEntries(new URLSearchParams(body)));
          res.setHeader('content-type', 'text/html; charset=utf-8');
          res.end(
            `<!doctype html><meta charset="utf-8"><title>artikel:</title><body style="font:17px/1.6 system-ui;background:#0A120E;color:#F3EFE6;padding:10vh 8vw"><p>Prototype stub: the "${form}" form was received (no data is stored).</p><p><a style="color:#D08A4C" href="${req.headers.referer ?? '/'}">Back</a></p></body>`,
          );
        });
      });
    },
    handleHotUpdate({ file, server: s }) {
      if (file.includes('/src/render/') || file.includes('/content/')) {
        s.ws.send({ type: 'full-reload' });
        return [];
      }
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const m = html.match(/<!--ak:render:([a-z-]+)-->/);
        if (!m) return html;
        const mod = server
          ? ((await server.ssrLoadModule('/src/render/index.ts')) as typeof import('./src/render/index'))
          : await import('./src/render/index');
        return html.replace(m[0], mod.renderPage(m[1]));
      },
    },
  };
}

export default defineConfig({
  plugins: [akRender()],
  server: { host: true },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        exhibition: resolve(import.meta.dirname, 'exhibition.html'),
        about: resolve(import.meta.dirname, 'about.html'),
        ...Object.fromEntries(
          ['index', 'story', 'image', 'sound', 'stay', 'checkin'].map((n) => [
            `showcase-${n}`,
            resolve(import.meta.dirname, `showcase/${n}.html`),
          ]),
        ),
      },
    },
  },
});
