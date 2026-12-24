import { describe, expect, it, vi } from 'vitest';
import { rewrite } from '../src/ia';
import { createProofreader } from '../src/redaccion';
import { aiGlobalsFor, cleanChoice, contextFor, ollamaLM, pullModel, ollamaRule, preferFirst, sortModels, type LMFactory } from '../src/ollama';

type Call = { url: string; body?: { model: string; messages: Array<{ role: string; content: string }>; options: Record<string, number> } };

// Ollama de mentira: lista los modelos y contesta con `reply`.
function fakeOllama(models: string[], reply: (last: string) => string) {
  const calls: Call[] = [];
  const f = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url: String(url), body });
    if (String(url).endsWith('/api/tags')) return new Response(JSON.stringify({ models: models.map((name) => ({ name })) }));
    const last = body.messages.at(-1).content as string;
    return new Response(JSON.stringify({ message: { role: 'assistant', content: reply(last) } }));
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe('Qwen local por Ollama', () => {
  it('ordena los Qwen primero, el más grande arriba', () => {
    expect(sortModels(['llama3:8b', 'qwen2.5:7b-instruct', 'qwen2.5:14b-instruct'])).toEqual(['qwen2.5:14b-instruct', 'qwen2.5:7b-instruct', 'llama3:8b']);
  });

  it('lee la elección guardada', () => {
    expect(cleanChoice({})).toEqual({ engine: 'chrome', model: '' });
    expect(cleanChoice({ motorIA: 'qwen', modeloQwen: 'qwen2.5:14b-instruct' })).toEqual({ engine: 'qwen', model: 'qwen2.5:14b-instruct' });
  });

  it('manda la consigna, el texto y los parámetros al modelo elegido', async () => {
    const { f, calls } = fakeOllama(['qwen2.5:14b-instruct'], () => 'Hola, ¿cómo estás?');
    const lm = ollamaLM('qwen2.5:14b-instruct', f);
    expect(await lm.availability()).toBe('available');
    const s = await lm.create({ initialPrompts: [{ role: 'system', content: 'Corregí' }], temperature: 0.1, topK: 1 });
    expect(await s.prompt('hola como estas')).toBe('Hola, ¿cómo estás?');
    const chat = calls.at(-1)!;
    expect(chat.url).toBe('http://127.0.0.1:11434/api/chat');
    expect(chat.body!.model).toBe('qwen2.5:14b-instruct');
    expect(chat.body!.messages).toEqual([{ role: 'system', content: 'Corregí' }, { role: 'user', content: 'hola como estas' }]);
    expect(chat.body!.options).toEqual({ temperature: 0.1, top_k: 1 });
  });

  it('el clon no arrastra lo que se habló después', async () => {
    const { f, calls } = fakeOllama(['q'], (t) => t.toUpperCase());
    const base = await ollamaLM('q', f).create({ initialPrompts: [{ role: 'system', content: 'x' }] });
    const a = await base.clone();
    await a.prompt('uno');
    const b = await base.clone();
    await b.prompt('dos');
    expect(calls.at(-1)!.body!.messages).toEqual([{ role: 'system', content: 'x' }, { role: 'user', content: 'dos' }]);
  });

  it('si el modelo no está instalado u Ollama no responde, no está disponible', async () => {
    expect(await ollamaLM('qwen2.5:14b-instruct', fakeOllama(['otro'], () => '').f).availability()).toBe('unavailable');
    const down = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
    expect(await ollamaLM('q', down).availability()).toBe('unavailable');
  });

  it('sin Ollama usa la IA de Chrome', async () => {
    const down = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
    const chrome: LMFactory = { availability: async () => 'available', create: async () => ({ prompt: async () => 'de Chrome', clone: async () => { throw new Error(); }, destroy() {} }) };
    const lm = preferFirst(ollamaLM('q', down), chrome);
    expect(await (await lm.create()).prompt('x')).toBe('de Chrome');
  });

  it('Gemma: usa su modelo; con uno de Qwen guardado, la IA de Chrome', async () => {
    expect(cleanChoice({ motorIA: 'gemma', modeloQwen: 'gemma3:4b' })).toEqual({ engine: 'gemma', model: 'gemma3:4b' });
    const chrome = {};
    expect(aiGlobalsFor(cleanChoice({ motorIA: 'gemma', modeloQwen: 'qwen2.5:7b-instruct' }), chrome)).toBe(chrome);
    const { f } = fakeOllama(['gemma3:4b'], () => 'Te escribo para coordinar la reunión.');
    const g = aiGlobalsFor({ engine: 'gemma', model: 'gemma3:4b' }, {}, f) as { LanguageModel: { availability(): Promise<string> } };
    expect(await g.LanguageModel.availability()).toBe('available');
  });

  it('con un texto largo pide más lugar para que la respuesta no se corte', () => {
    expect(contextFor([{ role: 'user', content: 'a'.repeat(1500) }])).toBeUndefined();
    expect(contextFor([{ role: 'system', content: 'b'.repeat(600) }, { role: 'user', content: 'a'.repeat(4500) }])).toBe(8192);
  });

  it('instalar un modelo: suma los archivos, avisa errores y cortes', async () => {
    const reply = (...parts: string[]) => (async () => new Response(new ReadableStream({ start(c) { for (const x of parts) c.enqueue(new TextEncoder().encode(x)); c.close(); } }))) as unknown as typeof fetch;
    const seen: number[] = [];
    await pullModel('gemma3:4b', (n) => seen.push(n), reply('{"status":"pulling"}\n{"digest":"a","total":100,"comp', 'leted":50}\n{"digest":"b","total":100}\n', '{"digest":"a","total":100,"completed":100}\n{"digest":"b","total":100,"completed":100}\n{"status":"success"}'));
    expect(seen).toEqual([50, 50, 50, 100]);
    await expect(pullModel('x', () => {}, reply('{"error":"no existe"}\n'))).rejects.toThrow('no existe');
    await expect(pullModel('x', () => {}, reply('{"status":"pulling"}\n'))).rejects.toThrow(/se cortó/);
  });

  it('reescribir usa Qwen cuando está elegido', async () => {
    const { f } = fakeOllama(['qwen2.5:7b-instruct'], () => 'Te escribo para coordinar la reunión.');
    const g = aiGlobalsFor({ engine: 'qwen', model: 'qwen2.5:7b-instruct' }, {}, f);
    expect(await rewrite('te escribo pa coordinar la reunion', 'formal', 'es', g)).toEqual({ ok: true, text: 'Te escribo para coordinar la reunión.' });
  });

  it('con la IA de Chrome elegida, no toca Ollama', () => {
    const g = { LanguageModel: undefined };
    expect(aiGlobalsFor({ engine: 'chrome', model: 'q' }, g)).toBe(g);
  });

  it('la redacción completa marca la palabra que falta con Qwen', async () => {
    const { f } = fakeOllama(['q'], (t) => (t === 'Esa fue primer computadora.' ? 'Esa fue mi primer computadora.' : t));
    const p = createProofreader(aiGlobalsFor({ engine: 'qwen', model: 'q' }, {}, f) as Parameters<typeof createProofreader>[0]);
    const ranges = await p.check('Esa fue primer computadora.', 'es', () => []);
    expect(ranges.map((r) => r.message)).toEqual(['Redacción (IA): Parece que falta una palabra: «mi».']);
  });

  it('la regla de red solo toca los pedidos de la extensión a Ollama', () => {
    const r = ollamaRule('abc');
    expect(r.condition).toEqual({ urlFilter: '|http://127.0.0.1:11434/', initiatorDomains: ['abc'], resourceTypes: ['xmlhttprequest', 'other'] });
    expect(r.action.requestHeaders).toEqual([{ header: 'origin', operation: 'set', value: 'http://127.0.0.1:11434' }]);
  });
});
