import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: {
    background: 'src/background.ts',
    offscreen: 'src/offscreen.ts',
    content: 'src/content.ts',
    bloqueo: 'src/bloqueo-content.ts',
    options: 'src/options-page.ts',
    plantillas: 'src/plantillas-page.ts',
    ayuda: 'src/ayuda-page.ts',
    bloqueador: 'src/bloqueador-page.ts',
  },
  bundle: true,
  outdir: 'dist',
  format: 'iife',
  target: 'chrome120',
  platform: 'browser',
  legalComments: 'none',
  // hunspell-asm: su versión ESM llama a un namespace de nanoid como función y rompe; la CommonJS anda.
  mainFields: ['browser', 'main'],
  logLevel: 'info',
});

// La página de herramientas va como módulo: pdf.js usa import dinámico y su propio worker.
await esbuild.build({
  entryPoints: { herramientas: 'src/herramientas-page.ts' },
  bundle: true,
  outdir: 'dist',
  format: 'esm',
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  target: 'chrome120',
  platform: 'browser',
  legalComments: 'none',
  mainFields: ['browser', 'module', 'main'],
  logLevel: 'info',
});
cpSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'dist/pdf.worker.min.mjs');

cpSync('manifest.json', 'dist/manifest.json');
cpSync('src/offscreen.html', 'dist/offscreen.html');
cpSync('src/options.html', 'dist/options.html');
cpSync('src/herramientas.html', 'dist/herramientas.html');
cpSync('src/plantillas.html', 'dist/plantillas.html');
cpSync('src/ayuda.html', 'dist/ayuda.html');
cpSync('src/bloqueador.html', 'dist/bloqueador.html');
cpSync('ayuda', 'dist/ayuda', { recursive: true });
cpSync('dict', 'dist/dict', { recursive: true });
cpSync('model', 'dist/model', { recursive: true });
cpSync('filtros', 'dist/filtros', { recursive: true });
cpSync('icons', 'dist/icons', { recursive: true, filter: (f) => !f.endsWith('.svg') });
