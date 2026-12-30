// Corregir todo el texto de una vez: primero las reglas seguras (sin IA) y después la IA, párrafo por párrafo.
// La IA no puede tocar nombres, @menciones, links, números ni lo que está entre comillas: si lo hace, se le
// pide de nuevo y, si insiste, ese párrafo queda solo con lo que corrigieron las reglas.
import type { Range } from './check';
import type { PromptGlobals } from './analisis';
import { cleanOutput } from './ia';
import { isGemma, sortModels } from './ollama';

export type FixMode = 'corregir' | 'entendible';
export const FIX_MODES: Array<[FixMode, string]> = [
  ['corregir', 'Corregir todo'],
  ['entendible', 'Corregir y que se entienda'],
];
export const cleanFixMode = (v: unknown): FixMode => (v === 'entendible' ? 'entendible' : 'corregir');

/** El modelo elegido para corregir: aparte del de «Reescribir con IA», porque acá conviene el más preciso. */
export const FIX_MODEL_KEY = 'modeloCorregir';
export const CHROME_AI = 'chrome';
/** Los modelos que sirven para corregir texto, el mejor primero (Qwen de más grande a más chico, después Gemma). */
export const fixModels = (names: string[]): string[] => {
  const usable = sortModels(names.filter((n) => /qwen|gemma/i.test(n) && !/embed|vl\b|vl:|coder/i.test(n)));
  // El mismo Qwen con otro contexto («…-12k») no suma.
  return usable.filter((n) => !usable.some((o) => o !== n && n.startsWith(`${o}-`)));
};
export const modelLabel = (m: string): string => {
  if (m === CHROME_AI) return 'IA de Chrome';
  const size = /(\d+(?:\.\d+)?b)\b/i.exec(m)?.[1];
  const name = isGemma(m) ? 'Gemma' : /qwen/i.test(m) ? 'Qwen' : m;
  return size ? `${name} ${size}` : name;
};

export type FixOne = { ok: true; text: string; ai: boolean; note?: 'sin-ia' | 'descartada' } | { ok: false; error: string };

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wordsOf = (s: string) => s.match(/[\p{L}\p{M}\p{N}'’]+/gu) ?? [];

/** Aplica lo que no deja dudas: reglas con una sola corrección, comas, signos que faltan y tildes. */
export function applySafe(text: string, ranges: readonly Range[]): string {
  let out = '';
  let at = 0;
  for (const r of [...ranges].sort((a, b) => a.start - b.start)) {
    const s = r.suggestions ?? [];
    if (!s.length || r.start < at) continue;
    const accent = (!r.kind || r.kind === 'spell' || r.kind === 'context') && fold(s[0]!) === fold(r.word);
    const rule = (r.kind === 'grammar' || r.kind === 'style' || r.kind === 'coma') && s.length === 1;
    if (r.kind === 'punct' && r.at !== undefined) {
      if (r.at < at) continue;
      out += text.slice(at, r.at) + s[0];
      at = r.at;
    } else if (accent || rule) {
      out += text.slice(at, r.start) + s[0];
      at = r.end;
    }
  }
  return out + text.slice(at);
}

const FIXED = /https?:\/\/\S*[^\s.,;:!?)]|[@#][\p{L}\p{N}_]+|\d+(?:[.,/:]\d+)*/gu;
const QUOTED = /["«“]([^"«»“”\n]+)["»”]/gu;

/** Qué cambió la IA que no podía cambiar; vacío si respetó todo. */
export function broken(before: string, after: string): string[] {
  const out: string[] = [];
  const has = new Set(after.match(FIXED) ?? []);
  const had = new Set(before.match(FIXED) ?? []);
  for (const x of had) if (!has.has(x)) out.push(x);
  for (const x of has) if (!had.has(x)) out.push(x);
  const all = fold(after);
  for (const m of before.matchAll(QUOTED)) if (!all.includes(fold(m[1]!.trim()))) out.push(`"${m[1]!.trim()}"`);
  // Nombres propios: con mayúscula y no al empezar una oración.
  const words = new Set(wordsOf(all));
  for (const m of before.matchAll(/(?<=[\p{L}\p{N},;:] )\p{Lu}[\p{L}\p{M}]+/gu)) if (!words.has(fold(m[0]))) out.push(m[0]);
  // Preguntas y exclamaciones que no estaban.
  for (const sign of ['?', '!']) if (after.includes(sign) && !before.includes(sign) && !before.includes(sign === '?' ? '¿' : '¡')) out.push(sign);
  const n = wordsOf(before).length;
  const m = wordsOf(after).length;
  if (m < n * 0.6 || m > n * 1.5 + 4) out.push('el largo del texto');
  return [...new Set(out)];
}

/** Palabras que la IA puso y no salen de ninguna del original (ni corregida ni conjugada): sinónimos y vueltas que nadie pidió. */
export function swapped(before: string, after: string, mode: FixMode): string[] {
  const had = wordsOf(fold(before));
  const root = (w: string) => w.slice(0, Math.min(3, w.length));
  const roots = new Set(had.map(root));
  // Las de hasta tres letras (artículos, preposiciones) se agregan o cambian al corregir.
  const news = [...new Set((after.match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => w.length > 3 && !roots.has(root(fold(w)))))];
  const allowed = Math.max(1, Math.floor(had.length / (mode === 'corregir' ? 40 : 15)));
  // «De ella» por «suya» cambia de quién se habla: ni uno.
  return news.length > allowed ? news : news.filter((w) => /^(?:suy|tuy|nuestr)[oa]s?$/i.test(w));
}

const BASE = [
  'El texto es de otra persona y va a publicarlo con su nombre: no lo contestes, no opines, no lo suavices ni censures nada.',
  'No agregues información, preguntas ni exclamaciones, y no saques ninguna idea.',
  'Dejá igual los nombres, las @menciones, los links, los números, las comillas, el género de las personas y quién hizo qué.',
];
const LANGUAGE: Record<string, string> = {
  es: 'Español rioplatense, con voseo («vos tenés»).',
  en: 'El texto está en inglés: corregilo en inglés de Estados Unidos, sin traducirlo.',
  pt: 'El texto está en portugués: corregilo en portugués de Brasil, sin traducirlo.',
};
const TASK: Record<FixMode, string> = {
  corregir:
    'Corregí TODOS los errores de ortografía, puntuación y gramática. Podés cambiar SOLO esto: lo que está mal escrito, los verbos y plurales que no coinciden, ' +
    'las palabras que sobran o faltan, y la puntuación (una oración que encadena varias ideas con comas se separa con punto o dos puntos). ' +
    'Lo que ya está bien queda con las mismas palabras y en el mismo orden: no uses sinónimos y no resumas.',
  entendible:
    'Corregí TODOS los errores y hacé que el texto se entienda a la primera lectura. Podés cambiar SOLO esto: partir una oración larga en oraciones cortas, ' +
    'cambiar el orden dentro de una oración enredada, sacar palabras repetidas y completar lo que falta para que la oración cierre. ' +
    'Lo que ya se entiende queda con las mismas palabras: no uses sinónimos, no resumas y no cambies la relación entre las ideas.',
};
export const fixSystem = (mode: FixMode, lang: string) =>
  [`Sos un corrector de textos${lang === 'es' ? ' en español' : ''}.`, TASK[mode], ...BASE, LANGUAGE[lang] ?? 'Respondé en el idioma del texto, sin traducirlo.', 'Respondé solo con el texto corregido.'].join(' ');

const EXAMPLE: Record<FixMode, [string, string]> = {
  corregir: [
    'La gente que vinieron ayer me dijeron que el local que estaba cerrado, te doy un dato, Pedro el dueño nunca aviso nada.',
    'La gente que vino ayer me dijo que el local estaba cerrado. Te doy un dato: Pedro, el dueño, nunca avisó nada.',
  ],
  entendible: [
    'Ayer la gente que vinieron, que el local que estaba cerrado me dijeron, te doy un dato, Pedro el dueño nunca aviso nada.',
    'Ayer la gente que vino me dijo que el local estaba cerrado. Te doy un dato: Pedro, el dueño, nunca avisó nada.',
  ],
};

export type FixDeps = {
  g: PromptGlobals;
  check(text: string): Range[] | Promise<Range[]>;
  invented(text: string): string[] | Promise<string[]>;
};

/** Un párrafo. Sin IA, igual devuelve lo que corrigen las reglas y lo avisa. */
export async function fixParagraph(text: string, mode: FixMode, lang: string, d: FixDeps): Promise<FixOne> {
  const safe = async (t: string) => applySafe(t, await d.check(t));
  // Los editores escriben los espacios seguidos como «espacio duro»: para corregir son espacios comunes.
  const clean = await safe(text.replace(/\u00a0/g, ' '));
  if (wordsOf(text).length < 3) return { ok: true, text: clean, ai: false };
  const LM = d.g.LanguageModel;
  const ready = LM ? await LM.availability().catch(() => 'unavailable') : 'unavailable';
  if (!LM || ready !== 'available') return { ok: true, text: clean, ai: false, note: 'sin-ia' };
  const shots = lang === 'es' ? [{ role: 'user', content: EXAMPLE[mode][0] }, { role: 'assistant', content: EXAMPLE[mode][1] }] : [];
  const initialPrompts = [{ role: 'system', content: fixSystem(mode, lang) }, ...shots];
  const known = new Set(wordsOf(text).map((w) => w.toLowerCase()));
  try {
    const s = await LM.create({ initialPrompts, temperature: 0, topK: 1 }).catch(() => LM.create({ initialPrompts }));
    try {
      let ask = clean;
      for (let i = 0; i < 2; i++) {
        // Un párrafo sigue siendo un párrafo: así se reemplaza en el campo sin romper los renglones.
        let out = cleanOutput(await s.prompt(ask)).replace(/\s*\n+\s*/g, ' ');
        if (!/[“”]/.test(text)) out = out.replace(/[“”]/g, '"');
        out = await safe(out);
        const bad = [...broken(clean, out), ...swapped(clean, out, mode), ...(await d.invented(out)).filter((w) => !known.has(w.toLowerCase()))];
        if (out && !bad.length) return { ok: true, text: out, ai: true };
        ask = `Cambiaste cosas que no podías cambiar: ${bad.slice(0, 8).join(', ')}. Corregí de nuevo este texto dejando eso exactamente como está en el original:\n${clean}`;
      }
    } finally {
      s.destroy();
    }
    return { ok: true, text: clean, ai: false, note: 'descartada' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export type FixAll = { text: string; paragraphs: Array<{ start: number; before: string; after: string }>; noAi: boolean; kept: number; stopped: boolean };

/** Todo el texto, un párrafo por vez. `start` es dónde empieza cada uno en el original. */
export async function fixAll(text: string, one: (paragraph: string) => Promise<FixOne>, o: { onProgress?(n: number, total: number): void; stopped?(): boolean } = {}): Promise<FixAll> {
  const parts = [...text.matchAll(/[^\n]+/g)].map((m) => {
    const lead = /^\s*/.exec(m[0])![0].length;
    return { start: m.index! + lead, before: m[0].trim() };
  }).filter((p) => /\p{L}/u.test(p.before));
  const res: FixAll = { text, paragraphs: [], noAi: false, kept: 0, stopped: false };
  for (let i = 0; i < parts.length; i++) {
    if (o.stopped?.()) {
      res.stopped = true;
      break;
    }
    o.onProgress?.(i + 1, parts.length);
    const r = await one(parts[i]!.before);
    if (!r.ok) throw new Error(r.error);
    if (r.note === 'sin-ia') res.noAi = true;
    if (r.note === 'descartada') res.kept++;
    if (r.text !== parts[i]!.before) res.paragraphs.push({ ...parts[i]!, after: r.text });
  }
  for (const p of [...res.paragraphs].reverse()) res.text = res.text.slice(0, p.start) + p.after + res.text.slice(p.start + p.before.length);
  return res;
}

/** Lo que hay que contarle a la persona, además del texto. */
export function fixNotice(r: FixAll): string {
  if (r.noAi) return 'Sin IA solo corregí lo que marcan las reglas. Para corregirlo del todo hace falta la IA de Chrome, Qwen o Gemma: se elige en la configuración, en «Reescribir con IA».';
  if (r.kept) return `En ${r.kept === 1 ? 'un párrafo' : `${r.kept} párrafos`} la IA cambiaba nombres, números o palabras que no debía: ahí dejé solo lo que marcan las reglas.`;
  return '';
}

/** Tramos del texto nuevo, marcando lo que cambió palabra por palabra (para mostrarlo resaltado). */
export function highlight(before: string, after: string): Array<{ text: string; changed: boolean }> {
  const cut = (s: string) => s.match(/\s+|[^\s]+/g) ?? [];
  const a = cut(before).filter((x) => x.trim());
  const b = cut(after);
  const bw = b.map((x, i) => ({ x, i })).filter((t) => t.x.trim());
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(bw.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = bw.length - 1; j >= 0; j--) L[i]![j] = a[i] === bw[j]!.x ? L[i + 1]![j + 1]! + 1 : Math.max(L[i + 1]![j]!, L[i]![j + 1]!);
  const same = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < bw.length; ) {
    if (a[i] === bw[j]!.x) {
      same.add(bw[j]!.i);
      i++;
      j++;
    } else if (L[i + 1]![j]! >= L[i]![j + 1]!) i++;
    else j++;
  }
  const out: Array<{ text: string; changed: boolean }> = [];
  b.forEach((x, i) => {
    const changed = !!x.trim() && !same.has(i);
    const last = out[out.length - 1];
    if (last && last.changed === changed) last.text += x;
    else out.push({ text: x, changed });
  });
  return out;
}
