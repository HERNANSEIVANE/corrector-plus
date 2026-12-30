// Revisar el sentido y reformular: le piden a la IA (la de Chrome o Qwen local) una respuesta en JSON
// y descartan lo que no se puede comprobar (fragmentos que no están en el texto, palabras inventadas).

type Avail = 'unavailable' | 'downloadable' | 'downloading' | 'available';
type Session = { prompt(text: string, o?: object): Promise<string>; destroy(): void };
export type PromptGlobals = { LanguageModel?: { availability(o?: object): Promise<Avail>; create(o?: object): Promise<Session> } };

export type AskError = 'sin-ia' | 'descargar' | 'fallo' | 'formato';
export type AskResult<T> = { ok: true; value: T } | { ok: false; error: AskError; detail?: string };

export const ASK_ERRORS: Record<AskError, string> = {
  'sin-ia': 'Esto necesita IA: la de Google Chrome (138 o más nuevo) o una local (Qwen o Gemma), que se elige en la configuración, en «Reescribir con IA».',
  descargar: 'Falta descargar el modelo de IA de Chrome: abrí la configuración y tocá «Descargar modelo».',
  fallo: 'La IA no pudo responder.',
  formato: 'La IA respondió algo que no se pudo leer. Probá de nuevo.',
};

// El JSON a veces viene envuelto en ```json … ``` o con texto alrededor.
export function parseJson(out: string): unknown {
  const t = out.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf('{');
    const b = t.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('sin JSON');
    return JSON.parse(t.slice(a, b + 1));
  }
}

// onText: lo que va escribiendo la IA, antes de terminar (solo con los modelos locales). signal: para cortar el pedido.
export type Live = { onText?: (soFar: string) => void; signal?: AbortSignal };

export async function askJson<T>(g: PromptGlobals, system: string, user: string, schema: object, read: (v: unknown) => T | null, examples: ReadonlyArray<readonly [string, string]> = [], live: Live = {}): Promise<AskResult<T>> {
  const LM = g.LanguageModel;
  if (!LM) return { ok: false, error: 'sin-ia' };
  try {
    const a = await LM.availability().catch(() => 'unavailable' as Avail);
    if (a === 'unavailable') return { ok: false, error: 'sin-ia' };
    if (a !== 'available') return { ok: false, error: 'descargar' };
    const shots = [{ role: 'system', content: system }, ...examples.flatMap(([user, assistant]) => [{ role: 'user', content: user }, { role: 'assistant', content: assistant }])];
    const s = await LM.create({ initialPrompts: shots, ...(examples.length ? { temperature: 0, topK: 1 } : { temperature: 0.3, topK: 3 }) }).catch(() =>
      LM.create({ initialPrompts: shots }),
    );
    try {
      // responseConstraint: la IA de Chrome (y Qwen por Ollama) responden con esa forma de JSON.
      const out = await s.prompt(user, { responseConstraint: schema, ...live }).catch((err: unknown) => {
        if (live.signal?.aborted) throw err;
        return s.prompt(user);
      });
      let value: T | null = null;
      try {
        value = read(parseJson(out));
      } catch {
        value = null;
      }
      return value ? { ok: true, value } : { ok: false, error: 'formato' };
    } finally {
      s.destroy();
    }
  } catch (err) {
    return { ok: false, error: 'fallo', detail: err instanceof Error ? err.message : String(err) };
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const fold = (s: string) => s.normalize('NFC').toLowerCase().replace(/[«»“”"]/g, '').replace(/\s+/g, ' ').trim();

// Dónde está el fragmento en el texto (sin importar mayúsculas ni espacios de más), o -1.
export function locate(text: string, fragment: string): { start: number; end: number } | null {
  const f = fold(fragment);
  if (f.length < 3) return null;
  // Mapa de cada carácter del texto plegado a su posición en el original.
  const map: number[] = [];
  let folded = '';
  let space = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (/[«»“”"]/.test(c)) continue;
    if (/\s/.test(c)) {
      if (space || !folded) continue;
      space = true;
      folded += ' ';
    } else {
      space = false;
      folded += c.toLowerCase();
    }
    map.push(i);
  }
  const at = folded.indexOf(f);
  if (at < 0) return null;
  return { start: map[at]!, end: map[at + f.length - 1]! + 1 };
}

// --- Revisar el sentido ---

export type SenseIssue = { fragment: string; problem: string; replacement: string; start: number; end: number };

const SENSE_SCHEMA = {
  type: 'object',
  properties: {
    problemas: {
      type: 'array',
      items: {
        type: 'object',
        properties: { fragmento: { type: 'string' }, problema: { type: 'string' }, reemplazo: { type: 'string' } },
        required: ['fragmento', 'problema', 'reemplazo'],
      },
    },
  },
  required: ['problemas'],
};

export const SENSE_SYSTEM = [
  'Sos un editor que revisa el SENTIDO de un texto, no la ortografía ni las tildes.',
  'Buscá solo problemas reales: frases ambiguas (que se pueden entender de dos maneras), contradicciones,',
  'palabras usadas con un significado equivocado (por ejemplo «prever» en lugar de «proveer», «aprender» en lugar de «enseñar»),',
  'conectores que no corresponden («por lo tanto», «sin embargo» que no se siguen de lo anterior), oraciones incompletas o confusas',
  'y referencias que no se sabe a qué apuntan.',
  'Para cada problema: en «fragmento» copiá EXACTAMENTE el pedazo del texto (corto, tal cual está escrito);',
  'en «problema» explicá en una oración qué se entiende mal; en «reemplazo» poné cómo quedaría ese mismo fragmento bien escrito,',
  'o dejalo vacío si hace falta reescribir más que ese pedazo.',
  'Respondé en español. Si el texto se entiende bien, devolvé la lista vacía. No inventes problemas ni corrijas el estilo.',
].join(' ');

export async function checkSense(g: PromptGlobals, text: string): Promise<AskResult<SenseIssue[]>> {
  const res = await askJson(g, SENSE_SYSTEM, text, SENSE_SCHEMA, (v) => {
    const list = (v as { problemas?: unknown }).problemas;
    return Array.isArray(list) ? list : null;
  });
  if (!res.ok) return res;
  const out: SenseIssue[] = [];
  for (const item of res.value) {
    const o = (item ?? {}) as Record<string, unknown>;
    const fragment = str(o.fragmento);
    const problem = str(o.problema);
    let replacement = str(o.reemplazo);
    // Solo lo que de verdad está en el texto: si la IA cita algo que no está, se descarta.
    const at = locate(text, fragment);
    if (!at || !problem) continue;
    if (fold(replacement) === fold(fragment)) replacement = '';
    if (out.some((x) => x.start < at.end && at.start < x.end)) continue;
    out.push({ fragment: text.slice(at.start, at.end), problem, replacement, ...at });
  }
  return { ok: true, value: out.sort((a, b) => a.start - b.start).slice(0, 15) };
}

// --- Reformular ---

export const REPHRASE_MAX = 4500;

const REPHRASE_SCHEMA = {
  type: 'object',
  properties: { versiones: { type: 'array', items: { type: 'string' } } },
  required: ['versiones'],
};

const VARIANT: Record<string, string> = {
  es: 'Escribí en español rioplatense; si el texto usa voseo (vos tenés), mantenelo.',
  en: 'Write in American English.',
  pt: 'Escreva em português do Brasil.',
};

export function rephraseSystem(lang: string): string {
  return [
    'Reformulá el texto de TRES maneras distintas entre sí: cambiá la estructura de las oraciones, el orden de las ideas y las palabras,',
    'pero mantené el significado, los datos, las cifras y los nombres. No agregues ni saques información: cada versión tiene el texto completo, con sus mismos párrafos.',
    VARIANT[lang] ?? 'Escribí en el mismo idioma que el texto.',
    'Usá solo palabras reales. Devolvé las tres versiones en «versiones», sin comillas ni explicaciones.',
  ].join(' ');
}

// Tres versiones; se descartan las que traen palabras inventadas (que no estaban en el original).
export async function rephrase(
  g: PromptGlobals,
  text: string,
  lang: string,
  invented: (out: string) => string[] | Promise<string[]>,
): Promise<AskResult<string[]> & { dropped?: number }> {
  const res = await askJson(g, rephraseSystem(lang), text, REPHRASE_SCHEMA, (v) => {
    const list = (v as { versiones?: unknown }).versiones;
    return Array.isArray(list) ? list.map(str).filter(Boolean) : null;
  });
  if (!res.ok) return res;
  const before = new Set((text.match(/[\p{L}\p{M}'’]+/gu) ?? []).map((w) => w.toLowerCase()));
  const kept: string[] = [];
  let dropped = 0;
  for (const v of new Set(res.value)) {
    if (fold(v) === fold(text)) continue;
    const bad = (await invented(v)).filter((w) => !before.has(w.toLowerCase()));
    if (bad.length) dropped++;
    else kept.push(v);
  }
  return { ok: true, value: kept.slice(0, 3), dropped };
}
