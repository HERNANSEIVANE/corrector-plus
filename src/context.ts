// Errores de palabra real («pazo» por «pasó»): la palabra existe, pero una variante
// ortográfica típica es mucho más probable entre sus vecinas, o ya la corregiste ahí antes.
import { withLocal, type Bigram } from './bigram';
import type { Range } from './check';
import { MAX_SUGGESTIONS, pairKey, SENTENCE_END, SENTENCE_START, type Learned } from './learned';
import { tokenize, type Token } from './tokenize';
import { spanishVariants } from './variants';

export const THRESHOLD = 100;
export { SENTENCE_START };
const BREAK = /[.!?¡¿\n]/;

export type ContextRange = Range & { kind: 'context'; suggestions: string[] };
export type ContextOpts = { model: Bigram | null; known: (w: string) => boolean; learned: Learned; threshold?: number };

// Solo hay contexto entre palabras separadas por espacios; otra cosa en el medio corta.
const joined = (text: string, a: Token, b: Token) => /^\s*$/.test(text.slice(a.end, b.start));

// Palabra anterior unida por espacios, o el inicio de oración: un solo recorrido para contexto y pares.
const before = (text: string, toks: Token[], i: number): Token | null => (i > 0 && joined(text, toks[i - 1], toks[i]) ? toks[i - 1] : null);
const prevOf = (text: string, toks: Token[], i: number) => before(text, toks, i)?.word.toLowerCase() ?? SENTENCE_START;

export function prevWord(text: string, start: number): string {
  const toks = tokenize(text);
  const i = toks.findIndex((t) => t.start === start);
  return i < 0 ? SENTENCE_START : prevOf(text, toks, i);
}

/** Las palabras pegadas (solo separadas por espacios) antes y después de un tramo, en minúscula. */
export function wordsAround(text: string, start: number, end: number): { prev?: string; next?: string } {
  return {
    prev: /([\p{L}\p{M}]+)[ \t\u00a0]+$/u.exec(text.slice(Math.max(0, start - 60), start))?.[1]?.toLowerCase(),
    next: /^[ \t\u00a0]+([\p{L}\p{M}]+)/u.exec(text.slice(end, end + 60))?.[1]?.toLowerCase(),
  };
}

export function findContext(text: string, { model, known, learned, threshold = THRESHOLD }: ContextOpts): ContextRange[] {
  const toks = tokenize(text);
  const accepted = new Set(learned.accepted);
  const out: ContextRange[] = [];
  const scored = model ? withLocal(model, learned.bigrams) : null;
  toks.forEach((t, i) => {
    const lower = t.word.toLowerCase();
    const initial = i === 0 || BREAK.test(text.slice(toks[i - 1].end, t.start));
    if (t.word !== lower && !(initial && t.word === lower[0].toUpperCase() + lower.slice(1))) return;
    const prev = prevOf(text, toks, i);
    const key = pairKey(prev, lower);
    if (accepted.has(key)) return;
    const fix = learned.fixes[key];
    const ranked = scored && known(lower) ? rank(scored, known, prev, lower, toks[i + 1] && joined(text, t, toks[i + 1]) ? toks[i + 1].word.toLowerCase() : SENTENCE_END, threshold) : [];
    if (!fix && !ranked.length) return;
    const suggestions = [...new Set([...(fix ? [fix] : []), ...ranked])].slice(0, MAX_SUGGESTIONS);
    out.push({ word: t.word, start: t.start, end: t.end, kind: 'context', suggestions });
  });
  return out;
}

// Cuánto más (o menos) hay que exigir según el cambio, medido sobre 2.100 notas de diarios argentinos: lo que se
// olvida es la tilde, así que agregarla pide menos; sacar una tilde o una eñe que alguien se tomó el trabajo de
// poner casi siempre es un error del corrector.
const unaccent = (w: string) => w.replace(/[áéíóú]/g, (c) => c.normalize('NFD')[0]!);
const INTERROGATIVES = new Set(['qué', 'cómo', 'cuándo', 'dónde', 'adónde', 'quién', 'quiénes', 'cuál', 'cuáles', 'cuánto', 'cuánta', 'cuántos', 'cuántas', 'sí', 'está']);
// Tildes optativas o en desuso: «sólo», «éste», «guión» no se sugieren nunca.
const OPTIONAL = new Set(['sólo', 'éste', 'ésta', 'éstos', 'éstas', 'ése', 'ésa', 'ésos', 'ésas', 'aquél', 'aquélla', 'aquéllos', 'aquéllas', 'guión']);
function strictness(word: string, fix: string): number {
  if (/ñ/.test(word) && !/ñ/.test(fix)) return Infinity;
  if (unaccent(word) !== unaccent(fix)) return 3;
  if (word === unaccent(word)) return 0.2;
  return INTERROGATIVES.has(word) ? Infinity : 50;
}

// Variantes que superan a la palabra escrita, de mejor a peor; vacío si la mejor no pasa el umbral.
function rank(model: Bigram, known: (w: string) => boolean, prev: string, word: string, next: string, threshold: number): string[] {
  const score = (w: string) => model.pBi(prev, w) * model.pBi(w, next);
  const base = score(word);
  const better = spanishVariants(word, (c) => model.has(c) && known(c))
    .map((c) => [c, score(c)] as const)
    .filter(([c, s]) => s > base && !OPTIONAL.has(c))
    .sort((a, b) => b[1] - a[1]);
  return better.length && better[0][1] / base > threshold * strictness(word, better[0][0]) ? better.map(([c]) => c) : [];
}

// Pares adyacentes del texto, sin contar una palabra marcada (empieza en skipStarts).
export function textPairs(text: string, skipStarts: ReadonlySet<number>): Record<string, number> {
  const toks = tokenize(text);
  const out: Record<string, number> = {};
  toks.forEach((t, i) => {
    const p = before(text, toks, i);
    if (skipStarts.has(t.start) || (p && skipStarts.has(p.start))) return;
    const key = pairKey(prevOf(text, toks, i), t.word);
    out[key] = (out[key] ?? 0) + 1;
  });
  return out;
}
