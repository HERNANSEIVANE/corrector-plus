// Qwen o Gemma locales (u otro modelo) servidos por Ollama en esta misma PC: el texto tampoco sale de la compu.
// Se presenta con la misma forma que la IA de Chrome (LanguageModel), así reescribir, parafrasear y la
// redacción completa lo usan sin cambios. Si Ollama no responde, se usa la IA de Chrome.

export const OLLAMA_URL = 'http://127.0.0.1:11434';
export const OLLAMA_ORIGINS = [`${OLLAMA_URL}/*`];
export const AI_ENGINE_KEY = 'motorIA';
export const QWEN_MODEL_KEY = 'modeloQwen';

export type AiEngine = 'chrome' | 'qwen' | 'gemma';
// El Gemma que se ofrece: liviano, para compus sin una placa de video grande.
export const GEMMA_MODEL = 'gemma3:4b';
export const isGemma = (model: string) => /gemma/i.test(model);
export const ENGINE_NAMES: Record<Exclude<AiEngine, 'chrome'>, string> = { qwen: 'Qwen local', gemma: 'Gemma local' };
export type AiChoice = { engine: AiEngine; model: string };
export const cleanEngine = (v: unknown): AiEngine => (v === 'qwen' || v === 'gemma' ? v : 'chrome');
// La clave del modelo es la misma para los dos (se llamó «modeloQwen» cuando solo había Qwen). Con Gemma elegido,
// un modelo guardado de Qwen no vale: sin Gemma instalado se usa la IA de Chrome.
export const cleanChoice = (r: Record<string, unknown>): AiChoice => {
  const engine = cleanEngine(r[AI_ENGINE_KEY]);
  const model = typeof r[QWEN_MODEL_KEY] === 'string' ? (r[QWEN_MODEL_KEY] as string) : '';
  return { engine, model: engine === 'gemma' && !isGemma(model) ? '' : model };
};

type Fetch = typeof fetch;
type Msg = { role: string; content: string };
type Avail = 'unavailable' | 'downloadable' | 'downloading' | 'available';
type PromptOpts = { responseConstraint?: object; onText?: (soFar: string) => void; signal?: AbortSignal };
export type LMSession = { prompt(text: string, o?: PromptOpts): Promise<string>; clone(): Promise<LMSession>; destroy(): void };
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

/** ¿Ollama está abierto? (aunque no tenga ningún modelo). */
export async function ollamaRunning(f: Fetch = fetch): Promise<boolean> {
  try {
    return (await f(`${OLLAMA_URL}/api/tags`)).ok;
  } catch {
    return false;
  }
}

/** Los Qwen primero (el más grande arriba), después el resto. */
export function sortModels(names: string[]): string[] {
  const size = (n: string) => Number(/(\d+(?:\.\d+)?)b\b/i.exec(n)?.[1] ?? 0);
  const qwen = (n: string) => (/qwen/i.test(n) ? 0 : 1);
  return [...names].sort((a, b) => qwen(a) - qwen(b) || size(b) - size(a) || a.localeCompare(b));
}

/** Los modelos que se ofrecen para cada motor: en Gemma, solo Gemma (el liviano arriba); en Qwen, el resto. */
export function modelsFor(engine: AiEngine, names: string[]): string[] {
  if (engine !== 'gemma') return sortModels(names.filter((n) => !isGemma(n)));
  return sortModels(names.filter(isGemma)).sort((a, b) => Number(b === GEMMA_MODEL) - Number(a === GEMMA_MODEL));
}

/** El modelo que se ofrece instalar para cada motor cuando no hay ninguno, y cuánto pesa la descarga. */
export const SUGGESTED: Record<Exclude<AiEngine, 'chrome'>, { model: string; size: string }> = {
  gemma: { model: GEMMA_MODEL, size: '3,4 GB' },
  qwen: { model: 'qwen2.5:7b-instruct', size: '4,7 GB' },
};
export const OLLAMA_DOWNLOAD = 'https://ollama.com/download';

/** Instala un modelo en Ollama e informa el avance. Si se corta, al repetir sigue desde donde quedó. */
export async function pullModel(model: string, onProgress: (pct: number) => void, f: Fetch = fetch): Promise<void> {
  const r = await f(`${OLLAMA_URL}/api/pull`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, stream: true }) });
  if (!r.ok || !r.body) throw new Error(`Ollama respondió ${r.status}`);
  // Una línea de JSON por paso. Un modelo son varios archivos: se suman para que el avance no vuelva atrás.
  const files = new Map<string, { total: number; done: number }>();
  let ready = false;
  let shown = 0;
  const line = (raw: string) => {
    if (!raw.trim()) return;
    const m = JSON.parse(raw) as { status?: string; error?: string; digest?: string; total?: number; completed?: number };
    if (m.error) throw new Error(m.error);
    if (m.status === 'success') ready = true;
    if (!m.digest || !m.total) return;
    files.set(m.digest, { total: m.total, done: m.completed ?? 0 });
    let total = 0;
    let done = 0;
    for (const x of files.values()) {
      total += x.total;
      done += x.done;
    }
    shown = Math.max(shown, Math.floor((done / total) * 100));
    onProgress(shown);
  };
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    rest += decoder.decode(value, { stream: !done });
    const lines = rest.split('\n');
    rest = lines.pop() ?? '';
    lines.forEach(line);
    if (done) break;
  }
  line(rest);
  if (!ready) throw new Error('la descarga se cortó; tocá de nuevo para seguir desde donde quedó');
}

// Ollama reserva 4096 tokens (texto + respuesta) si no se le pide más, y lo que no entra lo corta. Con un texto
// largo la respuesta puede ser tres veces el texto (Reformular): se pide más lugar solo ahí, porque ocupa memoria.
export const contextFor = (messages: Msg[]): number | undefined =>
  messages.reduce((n, m) => n + m.content.length, 0) > 2800 ? 8192 : undefined;

type ChatPart = { message?: { content?: string }; error?: string };

/** La respuesta a medida que la IA la escribe: una línea de JSON por pedacito. */
async function readStream(body: ReadableStream<Uint8Array>, onText: (soFar: string) => void): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  let out = '';
  const line = (raw: string) => {
    if (!raw.trim()) return;
    const part = JSON.parse(raw) as ChatPart;
    if (part.error) throw new Error(part.error);
    if (!part.message?.content) return;
    out += part.message.content;
    onText(out);
  };
  for (;;) {
    const { done, value } = await reader.read();
    rest += decoder.decode(value, { stream: !done });
    const lines = rest.split('\n');
    rest = lines.pop() ?? '';
    lines.forEach(line);
    if (done) break;
  }
  line(rest);
  return out;
}

/** Deja el modelo cargado y las instrucciones ya leídas: el pedido de verdad solo tiene que leer el texto. */
export async function warmModel(model: string, history: Msg[], f: Fetch = fetch): Promise<void> {
  const messages = [...history, { role: 'user', content: '.' }];
  const num_ctx = contextFor(messages);
  const r = await f(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: false, options: { num_predict: 1, ...(num_ctx ? { num_ctx } : {}) }, keep_alive: '30m' }),
  });
  if (!r.ok) throw new Error(`Ollama respondió ${r.status}`);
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
        ...(o?.signal ? { signal: o.signal } : {}),
        // keep_alive: el modelo queda cargado un rato y la oración siguiente no espera.
        // Con responseConstraint (como en la IA de Chrome), Ollama responde con esa forma de JSON.
        body: JSON.stringify({ model, messages, stream: !!o?.onText, options: { ...options, ...(contextFor(messages) ? { num_ctx: contextFor(messages) } : {}) }, keep_alive: '30m', ...(o?.responseConstraint ? { format: o.responseConstraint } : {}) }),
      });
      if (!r.ok) throw new Error(`Ollama respondió ${r.status}`);
      const out = o?.onText && r.body ? await readStream(r.body, o.onText) : (((await r.json()) as ChatPart).message?.content ?? '');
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

/** Las globales de IA según lo elegido: Qwen o Gemma (con la de Chrome de respaldo) o la de Chrome sola. */
export function aiGlobalsFor<G extends { LanguageModel?: unknown }>(choice: AiChoice, g: G, f: Fetch = fetch): G {
  if (choice.engine === 'chrome' || !choice.model) return g;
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
