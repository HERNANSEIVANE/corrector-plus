import { readBytes, readModel } from './bigram';
import { createEngine, handleRequest, type Request, type SpellEngine } from './engine';
import { createForeignEngine } from './foreign';
import type { Range } from './check';
import { combine } from './combo';
import { cleanLang, DICTS, LANGS, type Base, type Lang } from './idioma';
import { loadModule } from 'hunspell-asm';
import { parseComas } from './comas';
import { parseOpeners } from './openers';
import { rewriteChecked, type AIGlobals, type Tone } from './ia';
import { ASK_ERRORS, type PromptGlobals } from './analisis';
import { checkCoherence, coherenceHistory } from './coherencia';
import { wordsAround } from './context';
import { CHROME_AI, cleanFixMode, fixModels, fixParagraph } from './corregir';
import { aiGlobalsFor, cleanEngine, isGemma, ollamaModels, warmModel, type AiChoice } from './ollama';
import { ruleOf } from './reglas';
import { createDownloader } from './descarga';
import { createProofreader } from './redaccion';
import { parseThesaurus, synonyms, type Thesaurus } from './sinonimos';
import { translateLong } from './textos';
import { createTurn } from './turno';

async function load(): Promise<SpellEngine> {
  const [aff, dic] = await Promise.all([
    fetch(chrome.runtime.getURL('dict/es_AR.aff')).then((r) => {
      if (!r.ok) throw new Error(`no se pudo leer es_AR.aff (${r.status})`);
      return r.text();
    }),
    fetch(chrome.runtime.getURL('dict/es_AR.dic')).then((r) => {
      if (!r.ok) throw new Error(`no se pudo leer es_AR.dic (${r.status})`);
      return r.text();
    }),
  ]);
  return createEngine(aff, dic);
}

const ready = load();

// El modelo de contexto llega después; mientras tanto solo se ven los errores comunes.
void ready
  .then(async (engine) => {
    const t = performance.now();
    const r = await fetch(chrome.runtime.getURL('model/contexto.bin.gz'));
    if (!r.ok || !r.body) throw new Error(`no se pudo leer el modelo de contexto (${r.status})`);
    engine.setModel(await readModel(r.body));
    console.info(`[correctorcillo] modelo de contexto listo en ${Math.round(performance.now() - t)} ms`);
  })
  .catch((err: unknown) => console.warn('[correctorcillo] sin revisión de contexto', err));

// El modelo de posición del ¿ y ¡: chico, pero aparte; sin él los signos se ofrecen al inicio.
void ready
  .then(async (engine) => {
    const r = await fetch(chrome.runtime.getURL('model/aperturas.tsv.gz'));
    if (!r.ok || !r.body) throw new Error(`no se pudo leer el modelo de aperturas (${r.status})`);
    engine.setOpeners(parseOpeners(new TextDecoder().decode(await readBytes(r.body))));
  })
  .catch((err: unknown) => console.warn('[correctorcillo] sin modelo de aperturas', err));

// El modelo de comas: hasta que carga no se marca ninguna coma (silencio, no adivinar).
void ready
  .then(async (engine) => {
    const r = await fetch(chrome.runtime.getURL('model/comas.tsv.gz'));
    if (!r.ok || !r.body) throw new Error(`no se pudo leer el modelo de comas (${r.status})`);
    engine.setComas(parseComas(new TextDecoder().decode(await readBytes(r.body))));
  })
  .catch((err: unknown) => console.warn('[correctorcillo] sin modelo de comas', err));

const fileBytes = async (path: string) => {
  const r = await fetch(chrome.runtime.getURL(path));
  if (!r.ok) throw new Error(`no se pudo leer ${path} (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
};

// Inglés y portugués: Hunspell en WebAssembly, solo si se eligen.
let hunspell: ReturnType<typeof loadModule> | undefined;
const foreign = new Map<Base, Promise<SpellEngine>>();
function baseEngine(lang: Base): Promise<SpellEngine> {
  if (lang === 'es') return ready;
  let e = foreign.get(lang);
  if (!e) {
    e = (async () => {
      hunspell ??= loadModule();
      const factory = await hunspell;
      const name = DICTS[lang];
      const [aff, dic] = await Promise.all([fileBytes(`dict/${name}.aff`), fileBytes(`dict/${name}.dic`)]);
      const h = factory.create(factory.mountBuffer(aff, `${name}.aff`), factory.mountBuffer(dic, `${name}.dic`));
      return createForeignEngine(h, lang);
    })();
    e.catch(() => foreign.delete(lang));
    foreign.set(lang, e);
  }
  return e;
}

// Un idioma o una combinación (el principal + inglés).
const combos = new Map<Lang, Promise<SpellEngine>>();
function engineFor(lang: Lang): Promise<SpellEngine> {
  const [main, extra] = LANGS[lang].bases;
  if (!extra) return baseEngine(main);
  let e = combos.get(lang);
  if (!e) {
    e = Promise.all([baseEngine(main), baseEngine(extra)]).then(([a, b]) => combine(a, b));
    e.catch(() => combos.delete(lang));
    combos.set(lang, e);
  }
  return e;
}

// Sinónimos: el tesauro se carga recién la primera vez que se piden.
let thesaurus: Promise<Thesaurus> | undefined;
const loadThesaurus = () =>
  (thesaurus ??= (async () => {
    const r = await fetch(chrome.runtime.getURL('model/sinonimos.tsv.gz'));
    if (!r.ok || !r.body) throw new Error(`no se pudo leer el tesauro (${r.status})`);
    return parseThesaurus(new TextDecoder().decode(await readBytes(r.body)));
  })().catch((err: unknown) => {
    thesaurus = undefined;
    throw err;
  }));

// El motor de IA llega con cada pedido; la redacción guarda sesiones, así que hay una por motor.
const choiceOf = (raw: unknown): AiChoice => {
  const o = (typeof raw === 'object' && raw ? raw : {}) as { engine?: unknown; model?: unknown };
  return { engine: cleanEngine(o.engine), model: typeof o.model === 'string' ? o.model : '' };
};
const globalsFor = (raw: unknown) => aiGlobalsFor(choiceOf(raw), globalThis as AIGlobals);
// La redacción y la coherencia van de a una; la coherencia pasa adelante de las oraciones que faltan.
const turn = createTurn();
let proofreader = { key: '', p: createProofreader(undefined, turn) };
const proofreaderFor = (raw: unknown) => {
  const c = choiceOf(raw);
  const key = c.engine === 'chrome' ? 'chrome' : `${c.engine}:${c.model}`;
  if (proofreader.key !== key) proofreader = { key, p: createProofreader(globalsFor(raw) as Parameters<typeof createProofreader>[0], turn) };
  return proofreader.p;
};

// Con qué se corrige: lo elegido si está; si no, el mejor de los instalados. Sin Ollama, la IA de Chrome.
async function fixChoice(msg: { fixModel?: unknown }): Promise<{ models: string[]; chosen: string }> {
  const local = fixModels(await ollamaModels());
  const models = (globalThis as { LanguageModel?: unknown }).LanguageModel ? [...local, CHROME_AI] : local;
  const wanted = typeof msg.fixModel === 'string' ? msg.fixModel : '';
  return { models, chosen: models.includes(wanted) ? wanted : (models[0] ?? CHROME_AI) };
}

async function fixGlobals(msg: { fixModel?: unknown }): Promise<PromptGlobals> {
  const { chosen } = await fixChoice(msg);
  return (chosen === CHROME_AI ? globalThis : aiGlobalsFor({ engine: isGemma(chosen) ? 'gemma' : 'qwen', model: chosen }, globalThis as AIGlobals)) as PromptGlobals;
}

const aiReady = createDownloader(globalThis as AIGlobals);

// Cargar el modelo de la coherencia mientras se escribe. Si se usó hace poco, sigue cargado.
const WARM_FOR = 10 * 60_000;
let warm = { model: '', at: 0 };
async function warmUp(msg: { fixModel?: unknown }): Promise<void> {
  const { chosen } = await fixChoice(msg);
  if (chosen === CHROME_AI || (warm.model === chosen && Date.now() - warm.at < WARM_FOR)) return;
  warm = { model: chosen, at: Date.now() };
  await turn(() => warmModel(chosen, coherenceHistory()), true).catch(() => (warm = { model: '', at: 0 }));
}
// La revisión de coherencia en curso: si llega otra (el texto cambió), la anterior ya no sirve y se corta.
let reviewing: AbortController | undefined;

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.target !== 'offscreen') return;
  const lang = cleanLang(msg.lang);
  if (msg.type === 'synonyms' && typeof msg.word === 'string') {
    const word = msg.word;
    // El tesauro es de español: en inglés o portugués solo no hay sinónimos.
    if (LANGS[lang].bases[0] !== 'es') return void sendResponse({ ok: true, synonyms: [] });
    void loadThesaurus()
      .then((t) => sendResponse({ ok: true, synonyms: synonyms(t, word) }))
      .catch((err: unknown) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
  if (msg.type === 'rewrite' && typeof msg.text === 'string') {
    const text = msg.text;
    const userWords = Array.isArray(msg.userWords) ? (msg.userWords as string[]) : [];
    void engineFor(lang)
      .then((engine) => {
        // Inventada = lo que el corrector marca como error de ortografía en la versión de la IA.
        const invented = (out: string) => engine.check(out, userWords).filter((r) => !r.kind || r.kind === 'spell').map((r) => r.word);
        return rewriteChecked(text, msg.tone as Tone, LANGS[lang].bases[0], invented, globalsFor(msg.ai));
      })
      .then(sendResponse)
      .catch((err: unknown) => sendResponse({ ok: false, error: 'fallo', detail: String(err) }));
    return true;
  }
  if (msg.type === 'proofread' && typeof msg.text === 'string') {
    const text = msg.text;
    const userWords = Array.isArray(msg.userWords) ? (msg.userWords as string[]) : [];
    void engineFor(lang)
      .then((engine) => {
        const invented = (ws: string[]) => (ws.length ? engine.check(ws.join(' '), userWords).filter((r) => !r.kind || r.kind === 'spell').map((r) => r.word) : []);
        return proofreaderFor(msg.ai).check(text, LANGS[lang].bases[0], invented);
      })
      .then((ranges) => sendResponse({ ok: true, type: 'check', ranges }))
      .catch((err: unknown) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
  // Corregir todo: un párrafo por pedido, con el modelo elegido para corregir (o el mejor instalado).
  if (msg.type === 'fix' && typeof msg.text === 'string') {
    const text = msg.text;
    const userWords = Array.isArray(msg.userWords) ? (msg.userWords as string[]) : [];
    const off = new Set(Array.isArray(msg.rulesOff) ? (msg.rulesOff as string[]) : []);
    void engineFor(lang)
      .then(async (engine) => {
        const g = await fixGlobals(msg);
        return fixParagraph(text, cleanFixMode(msg.mode), LANGS[lang].bases[0], {
          g,
          check: (t) => engine.check(t, userWords, msg.learned).filter((r) => !off.has(ruleOf(r) ?? '')).map((r) => (r.suggestions || (r.kind && r.kind !== 'spell') ? r : { ...r, suggestions: engine.suggest(r.word, userWords, msg.learned, wordsAround(t, r.start, r.end)) })),
          invented: (t) => engine.check(t, userWords).filter((r) => !r.kind || r.kind === 'spell').map((r) => r.word),
        });
      })
      .then(sendResponse)
      .catch((err: unknown) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
  if (msg.type === 'coherence' && typeof msg.text === 'string') {
    const text = msg.text;
    // Las instrucciones y los ejemplos están pensados para el español.
    if (LANGS[lang].bases[0] !== 'es') return void sendResponse({ ok: false, message: 'La coherencia se revisa solo en español.' });
    reviewing?.abort();
    const mine = (reviewing = new AbortController());
    const onRanges = (ranges: Range[]) => void chrome.runtime.sendMessage({ type: 'coherencePart', dest: msg.dest, text, ranges }).catch(() => undefined);
    void fixGlobals(msg)
      .then((g) => turn(async () => (mine.signal.aborted ? { ok: false as const, error: 'fallo' as const, detail: 'el texto cambió' } : checkCoherence(g, text, { signal: mine.signal, ...(msg.dest ? { onRanges } : {}) })), true))
      .then((r) => {
        if (r.ok) warm = { ...warm, at: Date.now() };
        return r;
      })
      .then((r) => sendResponse(r.ok ? { ok: true, ranges: r.value } : { ok: false, message: ASK_ERRORS[r.error] + (r.detail ? ` (${r.detail})` : '') }))
      .catch((err: unknown) => sendResponse({ ok: false, message: String(err) }));
    return true;
  }
  if (msg.type === 'warm') {
    if (LANGS[lang].bases[0] === 'es') void warmUp(msg);
    return;
  }
  // Antes de usar la IA por un clic: si falta la de Chrome, empieza a bajarla.
  if (msg.type === 'aiReady') {
    void (msg.use === 'fix' ? fixGlobals(msg) : Promise.resolve(globalsFor(msg.ai)))
      .then((g) => aiReady(g as AIGlobals))
      .then(sendResponse)
      .catch((err: unknown) => sendResponse({ state: 'fallo', detail: String(err) }));
    return true;
  }
  if (msg.type === 'fixModels') {
    void fixChoice(msg).then(sendResponse).catch(() => sendResponse({ models: [], chosen: CHROME_AI }));
    return true;
  }
  if (msg.type === 'invented' && typeof msg.text === 'string') {
    const base = msg.base === 'en' || msg.base === 'pt' ? msg.base : 'es';
    const userWords = Array.isArray(msg.userWords) ? (msg.userWords as string[]) : [];
    const text = msg.text;
    void baseEngine(base)
      .then((engine) => sendResponse({ ok: true, words: engine.check(text, userWords).filter((r) => !r.kind || r.kind === 'spell').map((r) => r.word) }))
      .catch((err: unknown) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
  if (msg.type === 'translate' && typeof msg.text === 'string' && typeof msg.to === 'string') {
    // Con el clic recién hecho, Chrome deja bajar el idioma que falte.
    const allowDownload = navigator.userActivation?.isActive === true;
    void translateLong(msg.text, { from: 'auto', to: msg.to, fallbackFrom: LANGS[lang].bases[0], allowDownload }).then(sendResponse);
    return true;
  }
  if (msg.type !== 'check' && msg.type !== 'suggest') return;
  void engineFor(lang)
    .then((engine) => handleRequest(engine, msg as Request))
    .then(sendResponse)
    .catch((err: unknown) => sendResponse({ ok: false, error: String(err) }));
  return true;
});
