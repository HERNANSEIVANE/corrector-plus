// Qwen local (u otro modelo) servido por Ollama en esta misma PC: el texto tampoco sale de la compu.
// Se presenta con la misma forma que la IA de Chrome (LanguageModel), así reescribir, parafrasear y la
// redacción completa lo usan sin cambios. Si Ollama no responde, se usa la IA de Chrome.

export const OLLAMA_URL = 'http://127.0.0.1:11434';
export const OLLAMA_ORIGINS = [`${OLLAMA_URL}/*`];
export const AI_ENGINE_KEY = 'motorIA';
export const QWEN_MODEL_KEY = 'modeloQwen';

export type AiEngine = 'chrome' | 'qwen';
export type AiChoice = { engine: AiEngine; model: string };
export const cleanEngine = (v: unknown): AiEngine => (v === 'qwen' ? 'qwen' : 'chrome');
export const cleanChoice = (r: Record<string, unknown>): AiChoice => ({
  engine: cleanEngine(r[AI_ENGINE_KEY]),
  model: typeof r[QWEN_MODEL_KEY] === 'string' ? (r[QWEN_MODEL_KEY] as string) : '',
});

type Fetch = typeof fetch;
type Msg = { role: string; content: string };
type Avail = 'unavailable' | 'downloadable' | 'downloading' | 'available';
export type LMSession = { prompt(text: string, o?: { responseConstraint?: object }): Promise<string>; clone(): Promise<LMSession>; destroy(): void };
export type LMFactory = { availability(o?: object): Promise<Avail>; create(o?: object): Promise<LMSession> };

/** Modelos instalados en Ollama; vacío si no está corriendo. */
export async function ollamaModels(f: Fetch = fetch): Promise<string[]> {
  try {
    const r = await f(`${OLLAMA_URL}/api/tags`);
    if (!r.ok) return [];
    const data = (await r.json()) as { models?: Array<{ name?: string }> };
    return (data.models ?? []).map((m) => m.name ?? '').filter(Boolean);
  } catch {
    return [];
  }
}

/** Los Qwen primero (el más grande arriba), después el resto. */
export function sortModels(names: string[]): string[] {
  const size = (n: string) => Number(/(\d+(?:\.\d+)?)b\b/i.exec(n)?.[1] ?? 0);
  const qwen = (n: string) => (/qwen/i.test(n) ? 0 : 1);
  return [...names].sort((a, b) => qwen(a) - qwen(b) || size(b) - size(a) || a.localeCompare(b));
}

type CreateOpts = { initialPrompts?: Msg[]; temperature?: number; topK?: number };

/** Un modelo de Ollama con la forma de la Prompt API de Chrome. */
export function ollamaLM(model: string, f: Fetch = fetch): LMFactory {
  const session = (history: Msg[], options: Record<string, number>): LMSession => ({
    async prompt(text, o) {
      const messages = [...history, { role: 'user', content: text }];
      const r = await f(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // keep_alive: el modelo queda cargado un rato y la oración siguiente no espera.
        // Con responseConstraint (como en la IA de Chrome), Ollama responde con esa forma de JSON.
        body: JSON.stringify({ model, messages, stream: false, options, keep_alive: '30m', ...(o?.responseConstraint ? { format: o.responseConstraint } : {}) }),
      });
      if (!r.ok) throw new Error(`Ollama respondió ${r.status}`);
      const data = (await r.json()) as { message?: { content?: string } };
      const out = data.message?.content ?? '';
      history.push({ role: 'user', content: text }, { role: 'assistant', content: out });
      return out;
    },
    async clone() {
      return session([...history], options);
    },
    destroy() {},
  });
  return {
    async availability() {
      return (await ollamaModels(f)).includes(model) ? 'available' : 'unavailable';
    },
    async create(o: CreateOpts = {}) {
      const options: Record<string, number> = {};
      if (typeof o.temperature === 'number') options.temperature = o.temperature;
      if (typeof o.topK === 'number') options.top_k = o.topK;
      return session([...(o.initialPrompts ?? [])], options);
    },
  };
}

/** Usa el primero que esté listo; si ninguno, informa el estado del segundo (para ofrecer la descarga de Chrome). */
export function preferFirst(first: LMFactory, second?: LMFactory): LMFactory {
  const pick = async (o?: object) => ((await first.availability(o).catch(() => 'unavailable' as Avail)) === 'available' ? first : second);
  return {
    async availability(o) {
      const p = await pick(o);
      return p ? (p === first ? 'available' : p.availability(o)) : 'unavailable';
    },
    async create(o) {
      const p = await pick(o);
      if (!p) throw new Error('No hay IA disponible');
      return p.create(o);
    },
  };
}

/** Las globales de IA según lo elegido: Qwen (con la de Chrome de respaldo) o la de Chrome sola. */
export function aiGlobalsFor<G extends { LanguageModel?: unknown }>(choice: AiChoice, g: G, f: Fetch = fetch): G {
  if (choice.engine !== 'qwen' || !choice.model) return g;
  // Heredando de g: Translator, Rewriter y demás (no enumerables en globalThis) siguen a mano.
  const LanguageModel = preferFirst(ollamaLM(choice.model, f), g.LanguageModel as LMFactory | undefined);
  return Object.create(g, { LanguageModel: { value: LanguageModel, enumerable: true } }) as G;
}

// Ollama rechaza pedidos con origen chrome-extension:// (403) salvo que se configure OLLAMA_ORIGINS.
// Para no tocar la instalación de Ollama, la extensión presenta sus propios pedidos como locales.
export const OLLAMA_RULE_ID = 4711;
export const ollamaRule = (extensionId: string) => ({
  id: OLLAMA_RULE_ID,
  priority: 1,
  action: { type: 'modifyHeaders', requestHeaders: [{ header: 'origin', operation: 'set', value: OLLAMA_URL }] },
  condition: { urlFilter: `|${OLLAMA_URL}/`, initiatorDomains: [extensionId], resourceTypes: ['xmlhttprequest', 'other'] },
});
