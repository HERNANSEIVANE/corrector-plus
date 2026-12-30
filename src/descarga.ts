// La IA de Chrome se baja sola la primera vez que se usa. Chrome exige un clic para empezar: alcanza con el de
// «Reescribir» o «Corregir», porque el permiso del clic viaja con el mensaje hasta la página oculta de la extensión.
import { aiStatus, downloadModel, type AIGlobals } from './ia';

export type AiReady = { state: 'lista' | 'bajando' | 'sin-ia' | 'fallo'; pct?: number; detail?: string };

/** Una sola descarga a la vez, aunque la pidan varias pestañas. `chrome`: la IA del navegador, que es la que se baja. */
export function createDownloader(chrome: AIGlobals, soon = 400) {
  let job: Promise<void> | undefined;
  let pct = 0;
  let failed: string | undefined;
  /** ¿Se puede usar? Si falta el modelo, empieza a bajarlo y dice por dónde va. `g`: la IA elegida (puede ser la local). */
  return async function ready(g: AIGlobals): Promise<AiReady> {
    const st = await aiStatus(g);
    if (st === 'available') return { state: 'lista' };
    if (st === 'sin-ia' || st === 'unavailable') return job ? { state: 'bajando', pct } : { state: 'sin-ia' };
    if (!job && failed === undefined) {
      pct = 0;
      job = downloadModel((p) => (pct = Math.max(pct, p)), chrome)
        .then(() => undefined, (err: unknown) => void (failed = err instanceof Error ? err.message : String(err)))
        .finally(() => (job = undefined));
      // Si Chrome la rechaza, lo dice enseguida; si ya estaba bajada, también termina enseguida.
      await Promise.race([job, new Promise((done) => setTimeout(done, soon))]);
    }
    if (failed !== undefined) {
      const detail = failed;
      failed = undefined;
      return { state: 'fallo', detail };
    }
    return { state: 'bajando', pct };
  };
}

export const downloadText = (pct = 0) =>
  pct >= 100 ? 'Ya se bajó la IA de Chrome: la está preparando…' : `Bajando la IA de Chrome (una sola vez, varios GB)… ${pct}%. Si dejás esto abierto, al terminar sigue solo; si lo cerrás, la descarga continúa igual.`;

/** Espera a que esté. Devuelve '' si se puede seguir, o por qué no se pudo bajar. */
export async function waitReady(ask: () => Promise<AiReady | undefined>, show: (text: string) => void, alive: () => boolean, every = 1500): Promise<string> {
  for (;;) {
    const r = await ask();
    if (r?.state === 'fallo') {
      return /gesture|activation/i.test(r.detail ?? '')
        ? 'Chrome necesita un clic para empezar a bajar la IA: tocá el botón de nuevo.'
        : `Chrome no pudo bajar la IA${r.detail ? ` (${r.detail})` : ''}. Hacen falta unos 22 GB libres en el disco y conexión sin límite de datos.`;
    }
    if (r?.state !== 'bajando' || !alive()) return '';
    show(downloadText(r.pct));
    await new Promise((done) => setTimeout(done, every));
  }
}
