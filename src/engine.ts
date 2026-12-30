import { conDiptongo, irregular, pluralDoble } from './irregulares';
import nspell from 'nspell';
import { wordCount, type Bigram } from './bigram';
import type { Lang } from './idioma';
import { capSuggestions, findErrors, type Range } from './check';
import { findComas, type Comas } from './comas';
import { findContext } from './context';
import { expandWords, fold } from './inflect';
import { emptyLearned, MAX_SUGGESTIONS, MAX_WORD, SENTENCE_END, SENTENCE_START, typoChoices, type Learned } from './learned';
import type { Openers } from './openers';
import { findOpeners } from './punct';
import { COMUNES, PROPIOS } from './vocabulario-ar';
import { COMUNES_DIARIOS, PROPIOS_DIARIOS } from './vocabulario-diarios';
import { atSentenceStart, findRules, placeSlot } from './reglas';
import { spanishVariants } from './variants';
import { isVoseo, voseoFix } from './voseo';
import { farSuggestions, isDiminutive, isEnclitic } from './encliticos';
import { ABREVIATURAS, NOMBRES } from './nombres';
import { NOMBRES_AR } from './nombres-ar';
import { PROFESIONES } from './oficios';
import { PALABRAS_AR } from './palabras-ar';
import { enSuFrase } from './vocabulario-argentinismos';
import { isSigla } from './siglas';
import { isPrefixed } from './prefijos';
import { isDerived } from './derivadas';

export const MAX_CHECK_LEN = 150_000;
export { MAX_SUGGESTIONS };

export type Around = { prev?: string; next?: string };

export type SpellEngine = {
  check(text: string, userWords?: Iterable<string>, learned?: Learned): Range[];
  // around: las palabras de al lado, para poner primero la que va en esa frase («es com amigo» → «como», no «con»).
  suggest(word: string, userWords?: Iterable<string>, learned?: Learned, around?: Around): string[];
  // El modelo de contexto llega después: hasta entonces solo hay errores comunes.
  setModel(model: Bigram): void;
  // El modelo de posición del ¿ y ¡ también llega después: hasta entonces van al inicio.
  setOpeners(model: Openers): void;
  // Y el de comas: hasta que llega no se marca ninguna (silencio, no adivinar).
  setComas(model: Comas): void;
};

export type Request =
  | { type: 'check'; text: string; userWords?: string[]; learned?: Learned; lang?: Lang }
  | { type: 'suggest'; word: string; userWords?: string[]; learned?: Learned; lang?: Lang } & Around;

export type Response =
  | { ok: true; type: 'check'; ranges: Range[] }
  | { ok: true; type: 'suggest'; suggestions: string[] }
  | { ok: false; error: string };

// En palabras cortas solo cuenta la forma (tilde o mayúscula); en las largas, 1 o 2 ediciones.
function closeLimit(len: number): number {
  if (len <= 0) return -1;
  if (len <= 2) return 0;
  if (len <= 5) return 1;
  return 2;
}

// Damerau-Levenshtein en 3 filas (memoria O(m)), con corte si la fila ya supera el umbral.
function damerau(a: string, b: string, limit: number): number {
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) > limit) return limit + 1;
  let prev2 = Array.from({ length: m + 1 }, () => 0);
  let prev = Array.from({ length: m + 1 }, () => 0);
  let curr = Array.from({ length: m + 1 }, () => 0);
  for (let j = 0; j <= m; j++) prev[j] = j;
  for (let i = 1; i <= n; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let dist = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dist = Math.min(dist, prev2[j - 2] + 1);
      }
      curr[j] = dist;
      if (dist < rowMin) rowMin = dist;
    }
    if (rowMin > limit) return limit + 1;
    const tmp = prev2;
    prev2 = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[m];
}

function nearUserWords(word: string, userWords: Iterable<string>): string[] {
  const folded = fold(word);
  const limit = closeLimit(folded.length);
  if (limit < 0 || folded.length > MAX_WORD) return [];
  const seen = new Set<string>();
  const hits: { word: string; dist: number }[] = [];
  for (const cand of expandWords(userWords)) {
    const key = fold(cand);
    if (seen.has(key) || key.length > MAX_WORD) continue;
    if (Math.abs(key.length - folded.length) > limit) continue;
    const dist = damerau(folded, key, limit);
    if (dist > limit) continue;
    seen.add(key);
    hits.push({ word: cand, dist });
  }
  hits.sort((a, b) => a.dist - b.dist);
  return hits.map((h) => h.word);
}

const ACUTE: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
/** ¿La palabra está sin tilde y con una tilde en alguna vocal es una del diccionario? */
function lacksAccent(word: string, known: (w: string) => boolean): boolean {
  const w = word.toLowerCase();
  if (/[áéíóú]/.test(w)) return false;
  for (let i = 0; i < w.length; i++) {
    const v = ACUTE[w[i]!];
    if (v && known(w.slice(0, i) + v + w.slice(i + 1))) return true;
  }
  return false;
}

export function createEngine(aff: string, dic: string): SpellEngine {
  const spell = nspell(aff, dic);
  // Nombres y apellidos con tilde que es_AR no trae («Hernán», «Sánchez»).
  for (const n of new Set([...NOMBRES, ...NOMBRES_AR, ...ABREVIATURAS, ...PROFESIONES, ...PALABRAS_AR, ...PROPIOS, ...COMUNES, ...PROPIOS_DIARIOS, ...COMUNES_DIARIOS])) spell.add(n);
  const known = (w: string) => spell.correct(w);
  const base = (w: string) => known(w) || isVoseo(w, known) || isEnclitic(w, known) || isDiminutive(w, known);
  // Lo que solo pasa por diminutivo, derivado o prefijo no vale si la misma palabra existe con tilde:
  // «creditos» no es el diminutivo de «credo», es «créditos» mal escrito.
  const sure = (w: string) => known(w) || isVoseo(w, known) || isEnclitic(w, known);
  const full = (w: string) => sure(w) || ((isDiminutive(w, known) || isDerived(w, base)) && !lacksAccent(w, known));
  // Tras un prefijo, sin diminutivos: «nomico» pasa como diminutivo y dejaría pasar «economico».
  const afterPrefix = (w: string) => known(w) || isVoseo(w, known) || isEnclitic(w, known) || isDerived(w, base);
  const dict = { correct: (w: string) => full(w) || isSigla(w) || (isPrefixed(w, afterPrefix) && !lacksAccent(w, known)) };
  let model: Bigram | null = null;
  let openers: Openers | undefined;
  let comas: Comas | undefined;
  return {
    check(text, userWords = [], learned = emptyLearned()) {
      if (text.length > MAX_CHECK_LEN) return [];
      const spell = findErrors(text, dict, expandWords(userWords))
        .filter((r) => !enSuFrase(r.word, text.slice(Math.max(0, r.start - 20), r.start), text.slice(r.end, r.end + 20)));
      const context = findContext(text, { model, known: dict.correct, learned });
      const at = new Map(context.map((c) => [c.start, c]));
      // Si la palabra ya es error común, lo aprendido solo adelanta su sugerencia.
      const merged = spell.map((r) => {
        const c = at.get(r.start);
        at.delete(r.start);
        return c ? { ...r, suggestions: c.suggestions } : r;
      });
      // Las reglas explican mejor el problema: si pisan otro hallazgo, quedan ellas.
      // Salvo la mayúscula: si la palabra además está mal escrita, primero va la ortografía.
      const rules = findRules(text, 'es', known).filter((g) => g.rule !== 'MAYUSCULA_INICIO' || !spell.some((r) => r.start < g.end && r.end > g.start));
      const free = (r: Range) => !rules.some((g) => r.start < g.end && r.end > g.start);
      const rest = [...merged, ...at.values(), ...findOpeners(text, openers), ...findComas(text, comas)].filter(free);
      // La palabra mal escrita que abre una oración ofrece las correcciones con mayúscula.
      const capped = rest.map((r) =>
        (!r.kind || r.kind === 'spell' || r.kind === 'context') && /^\p{Ll}/u.test(r.word) && atSentenceStart(text, r.start)
          ? { ...r, cap: true, suggestions: r.suggestions && capSuggestions({ cap: true }, r.suggestions) }
          : r,
      );
      // Un lugar mal escrito después de «en», «desde»…: la corrección ya va con mayúscula.
      const placed = capped.map((r) => {
        if (r.kind && r.kind !== 'spell' && r.kind !== 'context') return r;
        const place = placeSlot(text.slice(Math.max(0, r.start - 30), r.start));
        return place ? { ...r, place, suggestions: r.suggestions && capSuggestions({ cap: r.cap, place }, r.suggestions) } : r;
      });
      return [...placed, ...rules].sort((a, b) => a.start - b.start);
    },
    setModel(m) {
      model = m;
    },
    setOpeners(m) {
      openers = m;
    },
    setComas(m) {
      comas = m;
    },
    suggest(word, userWords = [], learned = emptyLearned(), around = {}) {
      // Variantes y nspell también explotan con una palabra enorme; el tope vale para todo el pedido.
      if (fold(word).length > MAX_WORD) return [];
      const fix = voseoFix(word.toLowerCase(), known);
      const sameCase = (s: string) => (/^\p{Lu}/u.test(word) ? s.charAt(0).toUpperCase() + s.slice(1) : s);
      const sure = [...irregular(word), ...pluralDoble(word, known)].map(sameCase);
      const verbs = conDiptongo(word).map(sameCase);
      const all = [
        ...typoChoices(learned, word),
        ...sure,
        ...verbs,
        ...nearUserWords(word, userWords),
        ...(fix ? [fix] : []),
        ...rioplatense(spanishVariants(word, dict.correct), spell.suggest(word), model),
      ];
      // nspell solo mira a un cambio de distancia: si no encontró nada, se buscan palabras a dos cambios.
      if (!all.length) all.push(...rioplatense([], farSuggestions(word, dict.correct), model));
      // Si solo le falta (o le sobra) la tilde, esa va primero, y con la misma mayúscula: «Ruben» → «Rubén», no «Roben».
      const upper = /^\p{Lu}/u.test(word);
      const rank = (s: string) => (sure.includes(s) ? -1 : verbs.includes(s) ? 0 : fold(s) !== fold(word) ? 2 : /^\p{Lu}/u.test(s) === upper ? 0 : 1);
      // Lo que ya eligió la persona para esta palabra va antes; el resto, según las palabras de al lado.
      const chosen = new Set(typoChoices(learned, word));
      const m = model;
      const fits = (s: string) => {
        if (!m || chosen.has(s) || (!around.prev && !around.next)) return 0;
        const w = s.toLowerCase();
        return m.has(w) ? m.pBi(around.prev ?? SENTENCE_START, w) * m.pBi(w, around.next ?? SENTENCE_END) : 0;
      };
      return [...new Set(all)].sort((a, b) => rank(a) - rank(b) || Number(chosen.has(b)) - Number(chosen.has(a)) || fits(b) - fits(a)).slice(0, MAX_SUGGESTIONS);
    },
  };
}

// Las sugerencias del diccionario se quedan con las palabras que de verdad se usan en el Río de la Plata
// (las que aparecen en el corpus del modelo de contexto, sin rarezas) y se ordenan por frecuencia: «ahi» → «ahí», no «phi».
// Primero las variantes de tilde; si ninguna aparece en el corpus, se deja la lista como venía.
export function rioplatense(variants: string[], suggested: string[], model: Bigram | null): string[] {
  if (!model) return [...variants, ...suggested];
  const freq = (w: string) => wordCount(model, w.toLowerCase());
  // Fuera también las rarezas: cien veces menos usadas que la mejor opción («phi» al lado de «ahí»).
  const top = Math.max(0, ...[...variants, ...suggested].map(freq));
  const common = (w: string) => freq(w) > 0 && freq(w) * 100 >= top;
  const used = (list: string[]) => list.filter(common).sort((a, b) => freq(b) - freq(a));
  const v = used(variants);
  const s = used(suggested);
  return v.length || s.length ? [...v, ...s] : [...variants, ...suggested];
}

export function handleRequest(engine: SpellEngine, req: Request): Response {
  if (req.type === 'check') {
    return { ok: true, type: 'check', ranges: engine.check(req.text, req.userWords, req.learned) };
  }
  if (req.type === 'suggest') {
    return { ok: true, type: 'suggest', suggestions: engine.suggest(req.word, req.userWords, req.learned, { prev: req.prev, next: req.next }) };
  }
  return { ok: false, error: 'unknown' };
}
