// Revisión de la redacción con la IA de Chrome (Gemini Nano, en la compu): lo que ninguna regla ve,
// como una palabra que falta («Esa fue primer computadora» → «Esa fue mi primer computadora»).
// La IA devuelve la oración corregida; acá se compara con la original y cada diferencia chica se
// marca como un hallazgo de gramática con su corrección. Si la IA reescribe de más (muchos cambios),
// inventa palabras o toca solo tildes y mayúsculas (eso ya lo ven las otras reglas), no se marca nada.
import type { Turn } from './turno';
import type { Range } from './check';

export const RULE_IA = 'IA_REDACCION';
const MAX_WORDS_PER_HUNK = 3;
const MAX_HUNKS = 2;
// Una oración larga puede tener más errores: uno cada cinco palabras, hasta diez.
const hunksFor = (n: number) => Math.min(10, Math.max(MAX_HUNKS, Math.floor(n / 5)));
const MIN_WORDS = 3;
const MAX_SENTENCE = 1200;

export type Sentence = { start: number; text: string };
type Tok = { text: string; start: number; end: number };
export type Hunk = { from: number; to: number; insert: string[] };

const WORD = /[\p{L}\p{M}\p{N}'’]+/gu;
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const words = (text: string): Tok[] => [...text.matchAll(WORD)].map((m) => ({ text: m[0], start: m.index!, end: m.index! + m[0].length }));

// Oraciones completas: terminan en . ? ! … o en un salto de línea. La última, sin terminar, entra solo
// si ya tiene unas cuantas palabras (en los chats casi nunca se pone el punto final).
export function splitSentences(text: string): Sentence[] {
  const out: Sentence[] = [];
  const re = /[^.?!…\n]+(?:[.?!…]+|\n|$)/g;
  for (const m of text.matchAll(re)) {
    const raw = m[0];
    const lead = raw.length - raw.trimStart().length;
    const body = raw.trim();
    const n = words(body).length;
    const closed = /[.?!…\n]$/.test(raw) || m.index! + raw.length < text.length;
    if (n < MIN_WORDS || body.length > MAX_SENTENCE) continue;
    if (!closed && n < 5) continue;
    out.push({ start: m.index! + lead, text: body });
  }
  return out;
}

// Diferencias palabra por palabra (LCS) entre la oración y la corregida.
export function diffWords(a: string[], b: string[]): Hunk[] {
  const n = a.length;
  const m = b.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => Array.from({ length: m + 1 }, () => 0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i]![j] = a[i] === b[j] ? L[i + 1]![j + 1]! + 1 : Math.max(L[i + 1]![j]!, L[i]![j + 1]!);
  const hunks: Hunk[] = [];
  let i = 0;
  let j = 0;
  let cur: Hunk | null = null;
  const flush = () => {
    if (cur) hunks.push(cur);
    cur = null;
  };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      flush();
      i++;
      j++;
    } else if (j < m && (i === n || L[i]![j + 1]! >= L[i + 1]![j]!)) {
      cur ??= { from: i, to: i, insert: [] };
      cur.insert.push(b[j]!);
      j++;
    } else {
      cur ??= { from: i, to: i, insert: [] };
      cur.to = i + 1;
      i++;
    }
  }
  flush();
  return hunks;
}

// Convierte la corrección de la IA en hallazgos sobre el texto original. Vacío si no conviene mostrar nada.
export function correctionRanges(s: Sentence, corrected: string, invented: (words: string[]) => string[]): Range[] {
  const orig = words(s.text);
  const fixed = words(corrected).map((t) => t.text);
  if (!orig.length || !fixed.length) return [];
  // Tildes y mayúsculas son de la ortografía y las reglas: se comparan sin ellas.
  const hunks = diffWords(orig.map((t) => fold(t.text)), fixed.map(fold)).map((h) => ({
    ...h,
    // La palabra corregida tal como la escribió la IA (con su tilde).
    insert: h.insert.map((w) => fixed.find((f) => fold(f) === w) ?? w),
  }));
  if (!hunks.length || hunks.length > hunksFor(orig.length)) return [];
  if (hunks.some((h) => h.to - h.from > MAX_WORDS_PER_HUNK || h.insert.length > MAX_WORDS_PER_HUNK)) return [];
  const added = hunks.flatMap((h) => h.insert);
  if (invented(added).length) return [];
  const out: Range[] = [];
  for (const h of hunks) {
    const removed = orig.slice(h.from, h.to);
    // Voseo: la IA a veces lo pasa a tú («tenés» → «tienes»); eso no es un error.
    if (removed.some((t) => /(?:ás|és|ís|á|é|í)$/.test(t.text)) && h.insert.length === removed.length) continue;
    let start: number;
    let end: number;
    let suggestion: string;
    let message: string;
    if (!removed.length) {
      // Falta una palabra: se marca la siguiente (o la anterior, al final) y se propone con la que falta.
      const next = orig[h.from];
      const prev = orig[h.from - 1];
      if (next) {
        start = next.start;
        end = next.end;
        suggestion = `${h.insert.join(' ')} ${next.text}`;
      } else {
        start = prev!.start;
        end = prev!.end;
        suggestion = `${prev!.text} ${h.insert.join(' ')}`;
      }
      message = h.insert.length === 1 ? `Parece que falta una palabra: «${h.insert[0]}».` : `Parece que faltan palabras: «${h.insert.join(' ')}».`;
    } else if (!h.insert.length) {
      // Sobra: se marca junto con la palabra anterior (o la siguiente) para que al reemplazar quede bien el espacio.
      const prev = orig[h.from - 1];
      const next = orig[h.to];
      const keep = prev ?? next;
      if (!keep) continue;
      start = (prev ?? removed[0]!).start;
      end = (prev ? removed[removed.length - 1]! : next!).end;
      suggestion = keep.text;
      message = removed.length === 1 ? `Parece que sobra «${removed[0]!.text}».` : 'Parece que sobran palabras.';
    } else {
      start = removed[0]!.start;
      end = removed[removed.length - 1]!.end;
      suggestion = h.insert.join(' ');
      message = `Debería ser «${h.insert.join(' ')}».`;
    }
    const word = s.text.slice(start, end);
    if (fold(word) === fold(suggestion)) continue;
    out.push({ word, start: s.start + start, end: s.start + end, kind: 'grammar', rule: RULE_IA, message: `Redacción (IA): ${message}`, suggestions: [suggestion] });
  }
  return out;
}

export function systemPrompt(lang: string): string {
  if (lang === 'en') {
    return 'You are a proofreader. Fix only clear grammar mistakes in the sentence: missing or extra words (articles, possessives, prepositions), agreement and wrong word forms. Do not change style, vocabulary, punctuation or capitalization. If the sentence is correct, return it unchanged. Reply only with the sentence.';
  }
  if (lang === 'pt') {
    return 'Você é um revisor de português do Brasil. Corrija só erros gramaticais claros na frase: palavras que faltam ou sobram (artigos, possessivos, preposições), concordância e formas verbais erradas. Não mude estilo, vocabulário, pontuação nem maiúsculas. Se a frase estiver correta, devolva-a igual. Responda só com a frase.';
  }
  return [
    'Sos un corrector de español rioplatense. Corregí solo errores gramaticales claros en la oración:',
    'palabras que faltan o sobran (artículos, posesivos, preposiciones), concordancia de género y número, y verbos mal conjugados.',
    'No cambies el estilo, el vocabulario, el voseo («tenés», «mirá»), la puntuación ni las mayúsculas.',
    'No acortes ni simplifiques: «voy a ir», «tengo que hacer» o «vamos a tener que» están bien.',
    'Si la oración está bien, devolvela igual. Respondé solo con la oración.',
  ].join(' ');
}

// Ejemplos para que el modelo entienda qué se pide (y que lo correcto se devuelve igual).
export function examples(lang: string): Array<{ role: 'user' | 'assistant'; content: string }> {
  if (lang !== 'es') return [];
  return [
    { role: 'user', content: 'Esa fue primer computadora.' },
    { role: 'assistant', content: 'Esa fue mi primer computadora.' },
    { role: 'user', content: 'Mañana te paso el presupuesto y lo vemos.' },
    { role: 'assistant', content: 'Mañana te paso el presupuesto y lo vemos.' },
    { role: 'user', content: 'Los chicos fue a la escuela temprano.' },
    { role: 'assistant', content: 'Los chicos fueron a la escuela temprano.' },
    { role: 'user', content: 'El lunes vamos a tener que ir a ver al contador.' },
    { role: 'assistant', content: 'El lunes vamos a tener que ir a ver al contador.' },
    { role: 'user', content: 'Espero que me llamás cuando llegues.' },
    { role: 'assistant', content: 'Espero que me llames cuando llegues.' },
    { role: 'user', content: 'Si querés lo coordinamos para semana que viene.' },
    { role: 'assistant', content: 'Si querés lo coordinamos para la semana que viene.' },
  ];
}

type Session = { prompt(text: string): Promise<string>; clone?(): Promise<Session>; destroy(): void };
type LM = { availability(o?: object): Promise<string>; create(o?: object): Promise<Session> };

// Una sesión base por idioma (con la consigna y los ejemplos); cada oración va en un clon, así no se
// arrastra el historial. De a una por vez: el modelo local no atiende pedidos en paralelo.
export function createProofreader(g: { LanguageModel?: LM } = globalThis as { LanguageModel?: LM }, turn: Turn = (run) => run()) {
  const bases = new Map<string, Promise<Session | null>>();
  const cache = new Map<string, string>();
  let queue: Promise<unknown> = Promise.resolve();

  const baseFor = (lang: string) => {
    let b = bases.get(lang);
    if (!b) {
      b = (async () => {
        const LM = g.LanguageModel;
        if (!LM) return null;
        const a = await LM.availability().catch(() => 'unavailable');
        if (a !== 'available') return null;
        return LM.create({ initialPrompts: [{ role: 'system', content: systemPrompt(lang) }, ...examples(lang)], temperature: 0.1, topK: 1 }).catch(() =>
          LM.create({ initialPrompts: [{ role: 'system', content: systemPrompt(lang) }, ...examples(lang)] }),
        );
      })().catch(() => null);
      bases.set(lang, b);
      // Si no hay modelo todavía, se vuelve a probar más adelante (puede haberse descargado).
      void b.then((s) => {
        if (!s) setTimeout(() => bases.delete(lang), 60_000);
      });
    }
    return b;
  };

  const one = async (sentence: string, lang: string): Promise<string | null> => {
    const key = `${lang}\u0000${sentence}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const base = await baseFor(lang);
    if (!base) return null;
    const s = base.clone ? await base.clone() : base;
    try {
      const out = (await turn(() => s.prompt(sentence))).trim().replace(/^["«“](.*)["»”]$/s, '$1').trim();
      if (cache.size > 500) cache.delete(cache.keys().next().value!);
      cache.set(key, out);
      return out;
    } finally {
      if (s !== base) s.destroy();
    }
  };

  return {
    // Hallazgos de redacción para todo el texto; vacío si no hay IA.
    async check(text: string, lang: string, invented: (words: string[]) => string[]): Promise<Range[]> {
      const run = queue.then(async () => {
        const out: Range[] = [];
        for (const s of splitSentences(text)) {
          const fixed = await one(s.text, lang).catch(() => null);
          if (fixed) out.push(...correctionRanges(s, fixed, invented));
        }
        return out;
      });
      queue = run.catch(() => undefined);
      return run;
    },
  };
}
