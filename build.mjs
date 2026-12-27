import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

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

// El lector de texto de imágenes va entero adentro de la extensión. Trae escritas direcciones de internet para
// bajar sus partes: se sacan, así no puede cargar código de afuera (la tienda no lo permite).
mkdirSync('dist/ocr');
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'dist/ocr/worker.min.js');
cpSync('node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'dist/ocr/tesseract-core-simd-lstm.wasm.js');
for (const l of ['eng', 'spa']) cpSync(`node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `dist/ocr/${l}.traineddata.gz`);
for (const f of ['dist/ocr/worker.min.js', 'dist/herramientas.js', ...readdirSync('dist/chunks').map((f) => `dist/chunks/${f}`)]) {
  const code = readFileSync(f, 'utf8');
  if (code.includes('cdn.jsdelivr.net')) writeFileSync(f, code.replaceAll('https://cdn.jsdelivr.net', ''));
}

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
