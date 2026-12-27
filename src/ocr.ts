// El lector de texto de imágenes (Tesseract), con todo adentro de la extensión: no baja ni manda nada.
import { lineOf, type OcrLine } from './imagenes';

type Worker = Awaited<ReturnType<(typeof import('tesseract.js'))['createWorker']>>;
let worker: Promise<Worker> | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;

export async function readImageText(url: string, base: string): Promise<OcrLine[]> {
  clearTimeout(idle);
  worker ??= import('tesseract.js').then((m) =>
    // Es CommonJS: al armarlo, todo queda adentro de «default».
    (m.default ?? m).createWorker(['eng', 'spa'], 1, { workerPath: `${base}worker.min.js`, corePath: `${base}tesseract-core-simd-lstm.wasm.js`, langPath: base.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none' }),
  );
  worker.catch(() => (worker = null));
  const w = await worker;
  try {
    const r = await fetch(url, { credentials: 'omit' });
    if (!r.ok) throw new Error(`la imagen respondió ${r.status}`);
    const { data } = await w.recognize(await r.blob(), {}, { blocks: true, text: false });
    return (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.map((l) => lineOf(l.words))));
  } finally {
    // Ocupa memoria: si no se usa por un rato, se cierra.
    idle = setTimeout(() => {
      worker = null;
      void w.terminate();
    }, 60_000);
  }
}
