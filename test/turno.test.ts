import { expect, it, vi } from 'vitest';
import { checkCoherence, partialRanges, WAITING_REASON } from '../src/coherencia';
import { aiGlobalsFor, warmModel } from '../src/ollama';
import { createTurn } from '../src/turno';
import type { PromptGlobals } from '../src/analisis';

const T = 'La reunion es el martes a las diez en la oficina. Los espero a todos el jueves.';
const ANSWER = JSON.stringify({ problemas: [{ tipo: 'contradiccion', fragmento: 'a todos el jueves', motivo: 'Antes dice "martes".' }] });

it('las IA trabajan de a una; la que tiene prioridad pasa adelante de las que esperan, y un error no traba la cola', async () => {
  const turn = createTurn();
  const log: string[] = [];
  const job = (n: string) => async () => {
    log.push(`${n}+`);
    await new Promise((r) => setTimeout(r, 5));
    log.push(`${n}-`);
    if (n === 'a') throw new Error('x');
  };
  await Promise.all([turn(job('a')).catch(() => undefined), turn(job('b')), turn(job('c'), true)]);
  await turn(job('d'));
  expect(log).toEqual(['a+', 'a-', 'c+', 'c-', 'b+', 'b-', 'd+', 'd-']);
});

it('señala la frase apenas la IA la nombra, antes de tener el motivo', async () => {
  expect(partialRanges(T, ANSWER.slice(0, 40))).toEqual([]);
  // La respuesta llega partida en cualquier lado, también en el medio de una letra con tilde.
  const bytes = new TextEncoder().encode([...ANSWER].map((c) => JSON.stringify({ message: { content: c } })).join('\n') + '\n{"done":true}\n');
  const f = vi.fn(async (url: RequestInfo | URL, _init?: RequestInit) =>
    String(url).endsWith('/api/tags')
      ? new Response(JSON.stringify({ models: [{ name: 'q' }] }))
      : new Response(new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7)); c.close(); } })));
  const early = vi.fn();
  const res = await checkCoherence(aiGlobalsFor({ engine: 'qwen', model: 'q' }, {}, f) as PromptGlobals, T, { onRanges: early });
  expect(early).toHaveBeenCalledTimes(1);
  expect(early.mock.calls[0]![0]).toMatchObject([{ word: 'a todos el jueves', message: `Se contradice: ${WAITING_REASON}` }]);
  expect(res).toMatchObject({ ok: true, value: [{ word: 'a todos el jueves', message: 'Se contradice: Antes dice "martes".' }] });
});

it('si se corta porque el texto cambió, no vuelve a pedir lo mismo', async () => {
  const stop = new AbortController();
  const prompt = vi.fn(async () => {
    stop.abort();
    throw new Error('cortado');
  });
  const g = { LanguageModel: { availability: async () => 'available' as const, create: async () => ({ prompt, destroy() {} }) } };
  expect((await checkCoherence(g, T, { signal: stop.signal })).ok).toBe(false);
  expect(prompt).toHaveBeenCalledTimes(1);
});

it('precalentar pide con el mismo tamaño que el pedido de verdad (si no, Ollama vuelve a cargar el modelo)', async () => {
  const f = vi.fn(async (_u: RequestInfo | URL, _i?: RequestInit) => new Response('{}'));
  await warmModel('q', [{ role: 'system', content: 'x'.repeat(3000) }], f);
  expect(JSON.parse(String(f.mock.calls[0]![1]!.body))).toMatchObject({ model: 'q', keep_alive: '30m', options: { num_predict: 1, num_ctx: 8192 } });
});
