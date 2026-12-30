import { acceptPair, addBigrams, isMap, learnFix, learnTypo, parseLearned, type Learned } from './learned';
import { cleanLevel, cleanWords, IGNORED_KEY, LANG_KEY, LEVEL_KEY, TOOL_KEY, LEARNED_KEY, RULES_OFF_KEY, WORDS_KEY } from './prefs';
import { cleanLang, type Lang } from './idioma';
import { applyLevel, ruleOf } from './reglas';
import { handleGoogle, startSync } from './sync-bg';
import type { Range } from './check';
import { RULE_IA } from './redaccion';
import { FIX_MODEL_KEY } from './corregir';
import { RULE_SENTIDO } from './coherencia';
import { addNewDefaults, cleanHost, parseActive, parseSites, SITES_ADDED_KEY, SITES_OFF_KEY, SITES_ON_KEY, TEMPLATE_SITES_OFF_KEY } from './sitios';
import { openUserDict, type Storage } from './userDict';
import { startBlocker } from './bloqueo-bg';
import { BLOCK_ALLOW_KEY } from './bloqueo';
import { statusOf, X_HOSTS, X_PAGES } from './hilos';
import { REOPEN_KEY } from './version-nueva';
import { AI_ENGINE_KEY, cleanChoice, ollamaRule, OLLAMA_RULE_ID, QWEN_MODEL_KEY, type AiChoice } from './ollama';

const OFFSCREEN = 'offscreen.html';

const storage: Storage = {
  async load() {
    return cleanWords((await chrome.storage.local.get(WORDS_KEY))[WORDS_KEY]);
  },
  async save(words) {
    await chrome.storage.local.set({ [WORDS_KEY]: words });
  },
};

let dict = openUserDict(storage);
let userWords: Promise<string[]> = storage.load();

// Cambios hechos en otro lado (la página de opciones): el aviso ya trae el valor nuevo,
// así el chequeo siguiente lo usa sin esperar una relectura.
const readLearned = async () => parseLearned((await chrome.storage.local.get(LEARNED_KEY))[LEARNED_KEY]);
let learned: Promise<Learned> = readLearned();

// Reglas apagadas: se filtran antes de devolver el chequeo. («Ignorar acá» no pasa por acá: es de una sola vez.)
const readList = async (key: string) => new Set(cleanWords((await chrome.storage.local.get(key))[key]));
let lang: Promise<Lang> = chrome.storage.local.get(LANG_KEY).then((r) => cleanLang(r[LANG_KEY]));
let rulesOff: Promise<Set<string>> = readList(RULES_OFF_KEY);
let level = chrome.storage.local.get(LEVEL_KEY).then((r) => cleanLevel(r[LEVEL_KEY]));
// Motor de IA (Chrome o Qwen local): viaja con cada pedido, el offscreen no lee el almacenamiento.
const readAi = async (): Promise<AiChoice> => cleanChoice({ ...(await chrome.storage.local.get(AI_ENGINE_KEY)), ...(await chrome.storage.local.get(QWEN_MODEL_KEY)) });
let ai = readAi();

// Pedidos a Ollama (Qwen local): se presentan como locales, si no Ollama los rechaza (403).
void chrome.declarativeNetRequest
  ?.updateDynamicRules({ removeRuleIds: [OLLAMA_RULE_ID], addRules: [ollamaRule(chrome.runtime.id)] })
  .catch((err: unknown) => console.warn('[corrector-plus] sin regla para Ollama', err));

async function addToList(key: string, value: string): Promise<void> {
  const list = await readList(key);
  list.add(value);
  await chrome.storage.local.set({ [key]: [...list] });
}

async function visible(res: unknown): Promise<unknown> {
  const r = res as { ok?: boolean; type?: string; ranges?: Range[] };
  if (!r?.ok || r.type !== 'check' || !Array.isArray(r.ranges)) return res;
  const off = await rulesOff;
  return {
    ...r,
    ranges: applyLevel(
      r.ranges.filter((x) => {
        const rule = ruleOf(x);
        return !rule || !off.has(rule);
      }),
      await level,
    ),
  };
}

// En cadena, para que dos aprendizajes seguidos no se pisen.
// Si guardar falla, se avisa y se sigue con lo anterior: la cadena nunca queda rechazada.
function updateLearned(change: (l: Learned) => Learned): Promise<Learned> {
  learned = learned.then(async (l) => {
    const next = change(l);
    try {
      await chrome.storage.local.set({ [LEARNED_KEY]: next });
      return next;
    } catch (err) {
      console.warn('[correctorcillo] no se pudo guardar lo aprendido', err);
      return l;
    }
  });
  return learned;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[WORDS_KEY]) {
    userWords = Promise.resolve(cleanWords(changes[WORDS_KEY].newValue));
    dict = openUserDict(storage);
  }
  if (changes[LEARNED_KEY]) learned = Promise.resolve(parseLearned(changes[LEARNED_KEY].newValue));
  if (changes[LANG_KEY]) lang = Promise.resolve(cleanLang(changes[LANG_KEY].newValue));
  if (changes[LEVEL_KEY]) level = Promise.resolve(cleanLevel(changes[LEVEL_KEY].newValue));
  if (changes[AI_ENGINE_KEY] || changes[QWEN_MODEL_KEY]) ai = readAi();
  if (changes[RULES_OFF_KEY]) rulesOff = Promise.resolve(new Set(cleanWords(changes[RULES_OFF_KEY].newValue)));
});

async function ensureOffscreen(): Promise<void> {
  const url = chrome.runtime.getURL(OFFSCREEN);
  const existing = await chrome.runtime.getContexts?.({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [url],
  });
  if (existing && existing.length > 0) return;
  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN,
      reasons: ['DOM_PARSER'],
      justification: 'Cargar el diccionario de español una sola vez para revisar ortografía',
    });
  } catch (err) {
    const again = await chrome.runtime.getContexts?.({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [url],
    });
    if (!again?.length) throw err;
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target === 'offscreen') return;
  if (msg.type === 'check') {
    void (async () => {
      await ensureOffscreen();
      const words = await userWords;
      sendResponse(
        await visible(
          await chrome.runtime.sendMessage({
            target: 'offscreen',
            type: 'check',
            text: msg.text,
            userWords: words,
            learned: await learned,
            lang: await lang,
          }),
        ),
      );
    })();
    return true;
  }
  if (msg.type === 'suggest') {
    void (async () => {
      await ensureOffscreen();
      sendResponse(
        await chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'suggest',
          word: msg.word,
          prev: msg.prev,
          next: msg.next,
          userWords: await userWords,
          learned: await learned,
          lang: await lang,
        }),
      );
    })();
    return true;
  }
  // Redacción con IA: se apaga como cualquier regla («Desactivar esta regla» o en las opciones).
  if (msg.type === 'proofread' && typeof msg.text === 'string') {
    void (async () => {
      if ((await rulesOff).has(RULE_IA)) return sendResponse({ ok: true, type: 'check', ranges: [] });
      await ensureOffscreen();
      sendResponse(await visible(await chrome.runtime.sendMessage({ target: 'offscreen', type: 'proofread', text: msg.text, lang: await lang, userWords: await userWords, ai: await ai })));
    })().catch((err: unknown) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
  // Se empezó a escribir: la IA de la coherencia se va cargando (si el aviso está prendido).
  if (msg.type === 'warm') {
    void (async () => {
      if ((await rulesOff).has(RULE_SENTIDO)) return;
      await ensureOffscreen();
      const fixModel = (await chrome.storage.local.get(FIX_MODEL_KEY))[FIX_MODEL_KEY];
      await chrome.runtime.sendMessage({ target: 'offscreen', type: 'warm', fixModel, lang: await lang });
    })().catch(() => undefined);
    return;
  }
  // La frase señalada, antes de que la IA termine: se le pasa a la página que la pidió.
  if (msg.type === 'coherencePart') {
    if (msg.dest?.tab !== undefined) void chrome.tabs.sendMessage(msg.dest.tab, { type: 'coherencePart', text: msg.text, ranges: msg.ranges }, { frameId: msg.dest.frame ?? 0 }).catch(() => undefined);
    return;
  }
  // Coherencia: sola mientras se escribe (se apaga como cualquier regla) o cuando se la piden con el botón.
  if (msg.type === 'coherence' && typeof msg.text === 'string') {
    const from = sender as { tab?: { id?: number }; frameId?: number };
    const awake = keepAwake();
    void (async () => {
      if (!msg.force && (await rulesOff).has(RULE_SENTIDO)) return sendResponse({ ok: true, ranges: [] });
      await ensureOffscreen();
      const fixModel = (await chrome.storage.local.get(FIX_MODEL_KEY))[FIX_MODEL_KEY];
      sendResponse(await chrome.runtime.sendMessage({ target: 'offscreen', type: 'coherence', text: msg.text, fixModel, lang: await lang, dest: { tab: from.tab?.id, frame: from.frameId } }));
    })().catch((err: unknown) => sendResponse({ ok: false, message: String(err) })).finally(() => clearInterval(awake));
    return true;
  }
  // Corregir todo: el modelo elegido se guarda aparte del de «Reescribir con IA».
  if ((msg.type === 'fix' && typeof msg.text === 'string') || msg.type === 'fixModels') {
    const awake = keepAwake();
    void (async () => {
      if (typeof msg.model === 'string') await chrome.storage.local.set({ [FIX_MODEL_KEY]: msg.model });
      await ensureOffscreen();
      const fixModel = (await chrome.storage.local.get(FIX_MODEL_KEY))[FIX_MODEL_KEY];
      sendResponse(await chrome.runtime.sendMessage({ target: 'offscreen', type: msg.type, text: msg.text, mode: msg.mode, fixModel, lang: await lang, userWords: await userWords, learned: await learned, rulesOff: [...(await rulesOff)] }));
    })().catch((err: unknown) => sendResponse({ ok: false, error: String(err) })).finally(() => clearInterval(awake));
    return true;
  }
  // ¿Está la IA? Si falta la de Chrome, el clic que llegó hasta acá alcanza para empezar a bajarla.
  if (msg.type === 'aiReady') {
    void (async () => {
      await ensureOffscreen();
      const fixModel = (await chrome.storage.local.get(FIX_MODEL_KEY))[FIX_MODEL_KEY];
      sendResponse(await chrome.runtime.sendMessage({ target: 'offscreen', type: 'aiReady', use: msg.use, fixModel, ai: await ai }));
    })().catch((err: unknown) => sendResponse({ state: 'fallo', detail: String(err) }));
    return true;
  }
  // Sinónimos y reescritura: van directo al offscreen con el idioma elegido.
  if ((msg.type === 'synonyms' && typeof msg.word === 'string') || (msg.type === 'rewrite' && typeof msg.text === 'string')) {
    void (async () => {
      await ensureOffscreen();
      sendResponse(
        await chrome.runtime.sendMessage({ target: 'offscreen', type: msg.type, word: msg.word, text: msg.text, tone: msg.tone, lang: await lang, userWords: await userWords, ai: await ai }),
      );
    })().catch((err: unknown) => sendResponse({ ok: false, error: 'fallo', detail: String(err) }));
    return true;
  }
  // Palabras inventadas (parafraseo de la página de herramientas) y traducción desde un campo.
  if ((msg.type === 'invented' && typeof msg.text === 'string') || (msg.type === 'translate' && typeof msg.text === 'string')) {
    const awake = keepAwake();
    void (async () => {
      await ensureOffscreen();
      sendResponse(await chrome.runtime.sendMessage({ target: 'offscreen', type: msg.type, text: msg.text, base: msg.base, to: msg.to, lang: await lang, userWords: await userWords }));
    })().catch((err: unknown) => sendResponse({ ok: false, error: 'fallo', detail: String(err) })).finally(() => clearInterval(awake));
    return true;
  }
  if (handleGoogle(msg, sendResponse)) return true;
  if (msg.type === 'openTemplates') {
    void chrome.tabs.create({ url: chrome.runtime.getURL('plantillas.html') }).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'openHelp') {
    void chrome.tabs.create({ url: chrome.runtime.getURL('ayuda.html#plantillas') }).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'openTools' && typeof msg.text === 'string') {
    void openTools(msg.text, msg.mode === 'parafrasear' ? 'parafrasear' : 'traducir').then(() => sendResponse({ ok: true }));
    return true;
  }
  // Link de un hilo pegado en «Traducir y revisar»: se lee en una pestaña de X y se vuelve a la página.
  if (msg.type === 'readThread' && typeof msg.text === 'string') {
    const target = statusOf(msg.text);
    const replies = msg.replies === true;
    const from = (sender as { tab?: { id?: number } }).tab?.id;
    void (async () => {
      const res = target && (await readInTab(target.url, replies));
      if (from !== undefined) await chrome.tabs.update?.(from, { active: true }).catch(() => undefined);
      sendResponse(res?.text ? { text: res.text, notice: threadNotice(res, replies) } : { notice: 'No pude leer el hilo. Fijate en la pestaña de X que hayas entrado con tu cuenta y que la publicación se vea, y probá de nuevo.' });
    })().catch((err: unknown) => sendResponse({ notice: `No pude leer el hilo: ${String(err)}.` }));
    return true;
  }
  const { prev, word, choice } = msg;
  if (msg.type === 'learn' && typeof prev === 'string' && typeof word === 'string' && typeof choice === 'string') {
    void updateLearned((l) => {
      const fixed = learnFix(l, prev, word, choice);
      return msg.kind === 'context' ? fixed : learnTypo(fixed, word, choice);
    }).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'observe' && isMap(msg.additions)) {
    const additions = msg.additions as Record<string, number>;
    void updateLearned((l) => addBigrams(l, additions)).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'accept' && typeof prev === 'string' && typeof word === 'string') {
    void updateLearned((l) => acceptPair(l, prev, word)).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'disableRule' && typeof msg.rule === 'string') {
    void addToList(RULES_OFF_KEY, msg.rule).then(() => {
      rulesOff = readList(RULES_OFF_KEY);
      sendResponse({ ok: true });
    });
    return true;
  }
  if (msg.type === 'addWord' && typeof msg.word === 'string') {
    void (async () => {
      await (await dict).add(msg.word!);
      userWords = Promise.resolve([...(await dict).words()]);
      sendResponse({ ok: true });
    })();
    return true;
  }
});

// Abre «Traducir y parafrasear» con un texto (o un link) ya cargado.
async function openTools(texto: string, modo: 'traducir' | 'parafrasear' | 'resumir', aviso?: { texto: string; error?: boolean }, extra: object = {}): Promise<void> {
  await chrome.storage.local.set({ [TOOL_KEY]: { texto, modo, ...(aviso ? { aviso } : {}), ...extra } });
  await chrome.tabs.create({ url: chrome.runtime.getURL(`herramientas.html#${modo}`) });
}

// Hilos de X, desde el clic derecho: el del autor solo o con las respuestas.
const THREADS: Array<[string, string, 'traducir' | 'resumir', boolean]> = [
  ['cp-hilo-resumir', 'Resumir el hilo (solo el autor)', 'resumir', false],
  ['cp-hilo-resumir-resp', 'Resumir el hilo y las respuestas', 'resumir', true],
  ['cp-hilo-traducir', 'Traducir el hilo (solo el autor)', 'traducir', false],
  ['cp-hilo-traducir-resp', 'Traducir el hilo y las respuestas', 'traducir', true],
];
type ThreadReply = { text?: string; url?: string; partial?: boolean; busy?: boolean; error?: string; raw?: string; posts?: number; replies?: number } | null;
// Leer un hilo largo lleva más de 30 segundos, y Chrome apaga el segundo plano si en ese tiempo no hace nada.
const keepAwake = () => setInterval(() => void chrome.storage.local.get(TOOL_KEY), 20_000);
const askThread = (id: number, replies: boolean, fresh = false): Promise<ThreadReply> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => (timer = setTimeout(() => done(null), 120_000)));
  const reply = chrome.tabs.sendMessage(id, { type: 'hilo', replies, fresh }, { frameId: 0 }).catch(() => null) as Promise<ThreadReply>;
  return Promise.race([reply, late]).finally(() => clearTimeout(timer));
};
// La publicación de X que corresponde al clic: la de la página abierta, la del link o la que está debajo.
const postUnder = async (tabId: number, page = '', link = '') => {
  const known = statusOf(page) ?? statusOf(link);
  if (known) return known;
  const res = (await chrome.tabs.sendMessage(tabId, { type: 'publicacion' }, { frameId: 0 }).catch(() => null)) as { url?: string } | null;
  return res?.url ? statusOf(res.url) : null;
};
// Abre el hilo en una pestaña y lo lee. La cierra si pudo; si no, queda a la vista para ver qué pasó.
async function readInTab(url: string, replies: boolean): Promise<ThreadReply> {
  const opened = (await chrome.tabs.create({ url })).id;
  let res: ThreadReply = null;
  for (let i = 0; i < 40 && !res && opened !== undefined; i++) {
    await new Promise((r) => setTimeout(r, 500));
    res = await askThread(opened, replies, true);
  }
  // Si X cambió la página y no se pueden separar las publicaciones, va el texto que se ve.
  if (res && !res.text && res.raw) res.text = res.raw;
  if (res?.text && opened !== undefined) await chrome.tabs.remove?.(opened).catch(() => undefined);
  return res;
}
const threadNotice = (res: NonNullable<ThreadReply>, replies: boolean) => {
  if (res.raw) return 'No pude separar las publicaciones: va todo el texto que se ve en la página de X.';
  const n = res.posts ?? 0;
  return `Leí ${n} ${n === 1 ? 'publicación' : 'publicaciones'} del autor${replies ? ` y ${res.replies ?? 0} ${res.replies === 1 ? 'respuesta' : 'respuestas'}` : ''}${res.partial ? ' (es una parte: el hilo sigue)' : ''}.`;
};
// Siempre termina abriendo «Traducir y revisar»: con el hilo leído o, si no se pudo, con el link para reintentar.
async function openThread(tabId: number, modo: 'traducir' | 'resumir', replies: boolean, page?: string, link?: string): Promise<void> {
  const opciones = { hilo: replies ? 'respuestas' : 'autor' };
  const awake = keepAwake();
  try {
    const target = await postUnder(tabId, page, link);
    // Si la página abierta es la del hilo se lee ahí. Si no contesta, está ocupada o no lo encuentra, en una pestaña nueva.
    let res = statusOf(page ?? '') ? await askThread(tabId, replies) : null;
    if (!res?.text && target) res = await readInTab(target.url, replies).catch(() => null);
    if (res?.text) return await openTools(res.text, modo, { texto: threadNotice(res, replies) }, { link: res.text.split('\n\n')[1], opciones, ejecutar: true });
    const why = target ? 'No pude leer el hilo en X. El link quedó cargado: fijate que la publicación se vea en X y tocá el botón para probar de nuevo.' : 'Hacé clic derecho sobre una publicación de X, o pegá acá el link.';
    await openTools(target?.url ?? '', modo, { texto: why, error: true }, { opciones });
  } finally {
    clearInterval(awake);
  }
}

// Clic derecho: sobre lo seleccionado, un link o la página.
const MENUS: Array<[string, string]> = [
  ['cp-resumir', 'Resumir con Navaja Suiza'],
  ['cp-traducir', 'Traducir con Navaja Suiza'],
  ['cp-parafrasear', 'Parafrasear con Navaja Suiza'],
];
// Se rearman de a una vez: si se piden dos veces seguidas, la segunda espera a la primera.
let menus: Promise<void> = Promise.resolve();
function createMenus() {
  if (!chrome.contextMenus) return;
  menus = menus.then(() => chrome.contextMenus.removeAll()).then(async () => {
    if (await blocker.menu()) chrome.contextMenus.create({ id: 'cp-bloquear-elemento', title: 'Bloquear este elemento', contexts: ['page', 'image', 'video', 'frame', 'link'] });
    chrome.contextMenus.create({ id: 'cp-bloqueo-sitio', title: 'No bloquear anuncios en este sitio', contexts: ['page'] });
    for (const [id, title] of MENUS) chrome.contextMenus.create({ id, title, contexts: ['selection', 'link', 'page'] });
    const onX = { contexts: ['page', 'selection', 'link', 'image', 'video'], documentUrlPatterns: X_PAGES };
    chrome.contextMenus.create({ id: 'cp-hilo', title: 'Hilo de X', ...onX });
    for (const [id, title] of THREADS) chrome.contextMenus.create({ id, title, parentId: 'cp-hilo', ...onX });
    chrome.contextMenus.create({ id: 'cp-sitio-on', title: 'Usar el corrector y las plantillas en este sitio', contexts: ['page', 'editable', 'selection'] });
    chrome.contextMenus.create({ id: 'cp-sitio-off', title: 'No corregir en este sitio', contexts: ['page', 'editable', 'selection'] });
    chrome.contextMenus.create({ id: 'cp-plantillas-off', title: 'No mostrar plantillas en este sitio', contexts: ['page', 'editable', 'selection'] });
  });
}
const blocker = startBlocker(createMenus);
chrome.contextMenus?.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'cp-bloquear-elemento') {
    if (tab?.id !== undefined) void chrome.tabs.sendMessage(tab.id, { type: 'bloqueo-elegir' }, { frameId: info.frameId ?? 0 }).catch(() => null);
    return;
  }
  if (info.menuItemId === 'cp-bloqueo-sitio') {
    const site = cleanHost(info.pageUrl ?? '');
    if (site) {
      void chrome.storage.local.get(BLOCK_ALLOW_KEY).then((r) => {
        const sites = parseSites(r[BLOCK_ALLOW_KEY]);
        if (!sites.includes(site)) return chrome.storage.local.set({ [BLOCK_ALLOW_KEY]: [...sites, site].sort() });
      });
    }
    return;
  }
  if (info.menuItemId === 'cp-sitio-on') {
    // Lo agrega a la lista de sitios donde funciona y lo saca de las de «no usar».
    const site = cleanHost(info.pageUrl ?? '');
    if (site) {
      void chrome.storage.local.get([SITES_ON_KEY, SITES_OFF_KEY, TEMPLATE_SITES_OFF_KEY]).then((r) =>
        chrome.storage.local.set({
          [SITES_ON_KEY]: [...new Set([...parseActive(r[SITES_ON_KEY]), site])].sort(),
          [SITES_OFF_KEY]: parseSites(r[SITES_OFF_KEY]).filter((s) => s !== site),
          [TEMPLATE_SITES_OFF_KEY]: parseSites(r[TEMPLATE_SITES_OFF_KEY]).filter((s) => s !== site),
        }),
      );
    }
    return;
  }
  if (info.menuItemId === 'cp-sitio-off' || info.menuItemId === 'cp-plantillas-off') {
    const key = info.menuItemId === 'cp-sitio-off' ? SITES_OFF_KEY : TEMPLATE_SITES_OFF_KEY;
    const site = cleanHost(info.pageUrl ?? '');
    if (site) {
      void chrome.storage.local.get(key).then((r) => {
        const sites = parseSites(r[key]);
        if (!sites.includes(site)) return chrome.storage.local.set({ [key]: [...sites, site].sort() });
      });
    }
    return;
  }
  const thread = THREADS.find(([id]) => id === info.menuItemId);
  if (thread) {
    if (tab?.id !== undefined) void openThread(tab.id, thread[2], thread[3], info.pageUrl, info.linkUrl);
    return;
  }
  const modo = info.menuItemId === 'cp-parafrasear' ? 'parafrasear' : info.menuItemId === 'cp-resumir' ? 'resumir' : 'traducir';
  void (async () => {
    let texto = info.selectionText ?? '';
    if (texto && tab?.id !== undefined) {
      // El menú recorta los saltos de línea: se pide la selección completa a la pestaña.
      const full = (await chrome.tabs.sendMessage(tab.id, { type: 'selection' }, { frameId: info.frameId ?? 0 }).catch(() => null)) as { text?: string } | null;
      if (full?.text && full.text.trim().length >= texto.trim().length * 0.8) texto = full.text;
    }
    // En X, sin nada seleccionado: el link de la publicación, con las opciones del hilo.
    if (!texto && tab?.id !== undefined && X_HOSTS.test(info.pageUrl ?? '')) texto = (await postUnder(tab.id, info.pageUrl, info.linkUrl))?.url ?? '';
    // Resumir y Traducir arrancan solos; Parafrasear espera a que se elija el tono.
    await openTools(texto || info.linkUrl || info.pageUrl || '', modo, undefined, { ejecutar: modo !== 'parafrasear' });
  })();
});

chrome.action.onClicked.addListener(() => {
  void chrome.runtime.openOptionsPage();
});

// Después de «Actualizar ahora», se vuelve a abrir la página donde estaba.
chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.local.get(REOPEN_KEY).then(async (r) => {
    const url = r[REOPEN_KEY];
    if (typeof url !== 'string') return;
    await chrome.storage.local.remove(REOPEN_KEY);
    await chrome.tabs.create({ url });
  });
  createMenus();
  // Versiones anteriores guardaban «Ignorar acá» para siempre: se limpia.
  void chrome.storage.local.remove(IGNORED_KEY);
  void chrome.storage.local.get([SITES_ON_KEY, SITES_ADDED_KEY]).then((r) => {
    const next = addNewDefaults(r);
    if (next) return chrome.storage.local.set(next);
  });
  void ensureOffscreen();
});
chrome.runtime.onStartup.addListener(() => {
  void ensureOffscreen();
});

// Copia en Google Drive y contactos de Google (si el usuario entró con su cuenta).
startSync();
