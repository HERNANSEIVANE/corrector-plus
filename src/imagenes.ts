// Las imágenes de un hilo: el lector de texto copia lo que está escrito (no interpreta, así que no inventa) y
// las que no tienen texto las describe una IA que ve imágenes (Gemma u otra local, o la de Chrome).
import { IMAGE_MARK } from './hilos';
import { isGemma, OLLAMA_URL, type AiChoice } from './ollama';

export type OcrLine = { text: string; confidence: number };
const MAX_TEXT = 2500;
const MAX_IMAGES = 30;
// Describir lleva unos 20 segundos por imagen en una compu sin placa de video grande.
const MAX_DESCRIBED = 6;

export type OcrWord = { text: string; confidence: number; bbox: { x0: number; x1: number; y0: number; y1: number } };

/** Un renglón sin las palabras dudosas (los íconos se leen como letras sueltas) y con « | » entre columnas. */
export function lineOf(words: OcrWord[]): OcrLine {
  const good = words.filter((w) => w.confidence >= 60);
  let text = '';
  good.forEach((w, i) => {
    const gap = i ? w.bbox.x0 - good[i - 1]!.bbox.x1 : 0;
    text += (i ? (gap > 2 * (w.bbox.y1 - w.bbox.y0) ? ' | ' : ' ') : '') + w.text;
  });
  // Una columna sin ninguna palabra ni número es un dibujo.
  text = text.split(' | ').filter((t) => /\p{L}{2}|\d/u.test(t)).join(' | ');
  return { text, confidence: good.length ? good.reduce((n, w) => n + w.confidence, 0) / good.length : 0 };
}

/** Los renglones que se leyeron con seguridad, con las oraciones cortadas por el ancho otra vez unidas. '' si casi no hay texto. */
export function ocrText(lines: OcrLine[]): string {
  const good = lines.map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() })).filter((l) => l.confidence >= 70 && /\p{L}{2}|\d{2}/u.test(l.text));
  if (good.reduce((n, l) => n + (l.text.match(/\p{L}{3,}|\d{2,}/gu)?.length ?? 0), 0) < 4) return '';
  const wide = Math.max(...good.map((l) => l.text.length));
  let out = good[0]!.text;
  for (let i = 1; i < good.length; i++) out += (good[i - 1]!.text.length > wide * 0.7 && /^\p{Ll}/u.test(good[i]!.text) ? ' ' : '\n') + good[i]!.text;
  return out.length > MAX_TEXT ? `${out.slice(0, MAX_TEXT)}…` : out;
}

/** La misma imagen de X en otro tamaño. */
export function sized(url: string, name: 'medium' | 'large'): string {
  const u = new URL(url);
  if (u.searchParams.get('format') === 'webp') u.searchParams.set('format', 'jpg');
  u.searchParams.set('name', name);
  return u.href;
}

export const imagesIn = (text: string) => [...text.matchAll(IMAGE_MARK)].length;
export const withoutImages = (text: string) => text.replace(IMAGE_MARK, '[Imagen]');

export type ReadImages = {
  ocr(url: string): Promise<OcrLine[]>;
  describe(url: string): Promise<string | null>;
  onProgress?(n: number, total: number): void;
  stopped?(): boolean;
};

/** Cambia cada marca por lo que dice o muestra la imagen. */
export async function readImages(text: string, o: ReadImages): Promise<{ text: string; read: number; missed: number }> {
  const urls = [...new Set([...text.matchAll(IMAGE_MARK)].map((m) => m[1]!))];
  const found = new Map<string, string>();
  let described = 0;
  for (const [i, url] of urls.slice(0, MAX_IMAGES).entries()) {
    if (o.stopped?.()) break;
    o.onProgress?.(i + 1, Math.min(urls.length, MAX_IMAGES));
    // Si el lector falla, queda sin leer: una IA mirando un texto chico inventa.
    const lines = await o.ocr(sized(url, 'large')).catch((err: unknown) => (console.warn('[navaja] no se pudo leer la imagen', err), null));
    if (!lines) continue;
    const words = ocrText(lines);
    if (words) {
      found.set(url, `[Texto de la imagen: ${words}]`);
      continue;
    }
    if (described >= MAX_DESCRIBED || o.stopped?.()) continue;
    const seen = (await o.describe(sized(url, 'medium')).catch(() => null))?.replace(/\s+/g, ' ').trim();
    if (seen) {
      described++;
      found.set(url, `[Imagen: ${seen}]`);
    }
  }
  return { text: text.replace(IMAGE_MARK, (_, url: string) => found.get(url) ?? '[Imagen sin leer]'), read: found.size, missed: urls.length - found.size };
}

const IN: Record<string, string> = { es: 'español rioplatense', en: 'inglés de Estados Unidos', pt: 'portugués de Brasil' };
const ask = (lang: string) =>
  `Describí esta imagen en ${IN[lang] ?? IN.es}, en una o dos oraciones, sin títulos ni listas. Contá solo lo que se ve con claridad: no supongas nada, no identifiques personas y no completes lo que no se distingue.`;

type Fetch = typeof fetch;
async function base64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}

/** El modelo local que ve imágenes: el elegido si puede, si no Gemma, si no otro. */
export function visionModel(models: Array<{ name?: string; capabilities?: string[] }>, chosen: string): string | null {
  const able = models.filter((m) => m.name && (m.capabilities ? m.capabilities.includes('vision') : /gemma3:(?!1b|270m)|vl\b|vl:|llava|vision/i.test(m.name))).map((m) => m.name!);
  return able.find((n) => n === chosen) ?? able.find(isGemma) ?? able[0] ?? null;
}

type ImageLM = { availability(o: object): Promise<string>; create(o: object): Promise<{ prompt(p: unknown): Promise<string>; destroy(): void }> };

/** Qué muestra una imagen, o null si no hay una IA que pueda verla. */
export async function describeImage(url: string, lang: string, choice: AiChoice, g: { LanguageModel?: unknown }, signal?: AbortSignal, f: Fetch = fetch): Promise<string | null> {
  const r = await f(url, { credentials: 'omit', signal });
  if (!r.ok) return null;
  const blob = await r.blob();
  const local = async () => {
    const tags = await f(`${OLLAMA_URL}/api/tags`, { signal });
    const model = tags.ok ? visionModel(((await tags.json()) as { models?: [] }).models ?? [], choice.model) : null;
    if (!model) return null;
    const res = await f(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal,
      body: JSON.stringify({ model, stream: false, keep_alive: '30m', options: { temperature: 0.1, num_ctx: 8192, num_predict: 200 }, messages: [{ role: 'user', content: ask(lang), images: [await base64(blob)] }] }),
    });
    return res.ok ? (((await res.json()) as { message?: { content?: string } }).message?.content ?? null) : null;
  };
  const chrome = async () => {
    const LM = g.LanguageModel as ImageLM | undefined;
    const inputs = { expectedInputs: [{ type: 'image' }] };
    if (!LM || (await LM.availability(inputs)) !== 'available') return null;
    const s = await LM.create({ ...inputs, signal });
    try {
      return await s.prompt([{ role: 'user', content: [{ type: 'text', value: ask(lang) }, { type: 'image', value: blob }] }]);
    } finally {
      s.destroy();
    }
  };
  for (const way of choice.engine === 'chrome' ? [chrome, local] : [local, chrome]) {
    const out = await way().catch(() => null);
    if (out) return out;
    if (signal?.aborted) return null;
  }
  return null;
}
