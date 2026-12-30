// ¿Lo escrito es coherente? La IA avisa solo lo que no cierra: contradicciones, conectores al revés, frases sin
// sentido u oraciones que quedaron sin terminar. No propone cómo decirlo: eso lo sabe quien escribe.
import { askJson, locate, type AskResult, type Live, type PromptGlobals } from './analisis';
import type { Range } from './check';

export const RULE_SENTIDO = 'IA_SENTIDO';
export const COHERENCE_MAX = 6000;

export type CoherenceReply = { ok: true; ranges: Range[] } | { ok: false; message: string };

const KINDS: Record<string, string> = {
  contradiccion: 'Se contradice',
  conector: 'No se sigue de lo anterior',
  sin_sentido: 'No tiene sentido',
  incompleta: 'Quedó sin terminar',
};

const SCHEMA = {
  type: 'object',
  properties: {
    problemas: {
      type: 'array',
      items: {
        type: 'object',
        properties: { tipo: { type: 'string', enum: Object.keys(KINDS) }, fragmento: { type: 'string' }, motivo: { type: 'string' } },
        required: ['tipo', 'fragmento', 'motivo'],
      },
    },
  },
  required: ['problemas'],
};

export const COHERENCE_SYSTEM = [
  'Revisás si un texto en español es COHERENTE. Avisá solo si un lector común diría «esto no cierra». Hay cuatro tipos:',
  'contradiccion: dos datos del mismo texto que no pueden ser ciertos a la vez (dos días para la misma reunión, dos cantidades para lo mismo).',
  'conector: «por lo tanto», «sin embargo», «porque»… une dos ideas que no se siguen, y la conclusión es la contraria de la esperable.',
  'sin_sentido: una frase imposible o de palabras sueltas que no significan nada juntas.',
  'incompleta: una oración que arranca y nunca dice qué pasó, porque le falta el verbo principal.',
  'Que dos personas distintas hagan o piensen cosas opuestas, o que alguien critique a los que rodean a quien defiende, NO es una contradicción.',
  'NO son problemas: la ironía y el sarcasmo, las opiniones, los insultos, las acusaciones, lo que no conocés (nombres, programas, términos legales o técnicos),',
  'los datos que faltan, lo que se podría explicar mejor, las expresiones argentinas, las frases cortas sin verbo («Un éxito.») y las faltas de ortografía.',
  'En «fragmento» copiá EXACTAMENTE el pedazo del texto que no cierra, lo más corto posible. En «motivo» explicá en una oración corta qué no cierra.',
  'La mayoría de los textos son coherentes: ante la duda, devolvé la lista vacía.',
].join(' ');

const none = JSON.stringify({ problemas: [] });
const one = (tipo: string, fragmento: string, motivo: string) => JSON.stringify({ problemas: [{ tipo, fragmento, motivo }] });
const EXAMPLES: Array<[string, string]> = [
  ['Genial, otra hora esperando el colectivo. Un servicio de lujo. El juez rechazó la excepción y corrió traslado.', none],
  ['El taller abre de lunes a viernes. Pasá el domingo, que está abierto como todos los domingos.', one('contradiccion', 'Pasá el domingo, que está abierto como todos los domingos', 'Antes dice que abre solo de lunes a viernes.')],
  ['Ese tipo es un mentiroso y sus amigos lo cubren. Lo dijo en un programa de Neura y nadie le contestó nada.', none],
  ['La vecina que vino a la mañana con los papeles del auto. Después te cuento.', one('incompleta', 'La vecina que vino a la mañana con los papeles del auto', 'No dice qué pasó con la vecina.')],
  ['Te mando la factura de los 5 equipos. Cualquier cosa avisame y lo vemos el lunes.', none],
  ['Me trataron bárbaro y todo llegó en fecha. Por eso no les compro nunca más.', one('conector', 'Por eso no les compro nunca más', 'Si lo trataron bien, se espera lo contrario.')],
];

/** Lo que va antes del texto en cada pedido (para dejarlo leído de antemano). */
export const coherenceHistory = () => [
  { role: 'system', content: COHERENCE_SYSTEM },
  ...EXAMPLES.flatMap(([user, assistant]) => [{ role: 'user', content: user }, { role: 'assistant', content: assistant }]),
];

export const WAITING_REASON = 'la IA está terminando de escribir por qué…';

/** Las frases que la IA ya señaló aunque no haya terminado de escribir el motivo. */
export function partialRanges(text: string, soFar: string): Range[] {
  const out: Range[] = [];
  for (const m of soFar.matchAll(/"tipo"\s*:\s*"(\w+)"\s*,\s*"fragmento"\s*:\s*("(?:[^"\\]|\\.)*")/g)) {
    let fragment = '';
    try {
      fragment = JSON.parse(m[2]!) as string;
    } catch {
      continue;
    }
    const label = KINDS[m[1]!];
    const at = locate(text, fragment);
    if (!label || !at || out.some((r) => r.start < at.end && at.start < r.end)) continue;
    out.push({ word: text.slice(at.start, at.end), ...at, kind: 'grammar', rule: RULE_SENTIDO, message: `${label}: ${WAITING_REASON}`, suggestions: [] });
  }
  return out.sort((a, b) => a.start - b.start).slice(0, 5);
}

type Early = { onRanges?: (ranges: Range[]) => void; signal?: AbortSignal };

export async function checkCoherence(g: PromptGlobals, text: string, { onRanges, signal }: Early = {}): Promise<AskResult<Range[]>> {
  let shown = 0;
  const live: Live = {
    ...(signal ? { signal } : {}),
    ...(onRanges
      ? {
          onText: (soFar) => {
            const found = partialRanges(text, soFar);
            if (found.length <= shown) return;
            shown = found.length;
            onRanges(found);
          },
        }
      : {}),
  };
  const res = await askJson(g, COHERENCE_SYSTEM, text.replace(/\u00a0/g, ' '), SCHEMA, (v) => {
    const list = (v as { problemas?: unknown }).problemas;
    return Array.isArray(list) ? (list as unknown[]) : null;
  }, EXAMPLES, live);
  if (!res.ok) return res;
  const out: Range[] = [];
  for (const item of res.value) {
    const o = (item ?? {}) as Record<string, unknown>;
    const label = KINDS[String(o.tipo)];
    const why = typeof o.motivo === 'string' ? o.motivo.trim() : '';
    // Solo lo que de verdad está en el texto.
    const at = typeof o.fragmento === 'string' ? locate(text, o.fragmento) : null;
    if (!label || !why || !at || out.some((r) => r.start < at.end && at.start < r.end)) continue;
    out.push({ word: text.slice(at.start, at.end), ...at, kind: 'grammar', rule: RULE_SENTIDO, message: `${label}: ${why}`, suggestions: [] });
  }
  return { ok: true, value: out.sort((a, b) => a.start - b.start).slice(0, 5) };
}
