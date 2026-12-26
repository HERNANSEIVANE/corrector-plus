import { acceptPair, addBigrams, isMap, learnFix, learnTypo, parseLearned, type Learned } from './learned';
import { cleanLevel, cleanWords, IGNORED_KEY, LANG_KEY, LEVEL_KEY, TOOL_KEY, LEARNED_KEY, RULES_OFF_KEY, WORDS_KEY } from './prefs';
import { cleanLang, type Lang } from './idioma';
import { applyLevel, ruleOf } from './reglas';
import { handleGoogle, startSync } from './sync-bg';
import type { Range } from './check';
import { RULE_IA } from './redaccion';
import { addNewDefaults, cleanHost, parseActive, parseSites, SITES_ADDED_KEY, SITES_OFF_KEY, SITES_ON_KEY, TEMPLATE_SITES_OFF_KEY } from './sitios';
import { openUserDict, type Storage } from './userDict';
import { startBlocker } from './bloqueo-bg';
import { BLOCK_ALLOW_KEY } from './bloqueo';
import { statusOf, X_PAGES } from './hilos';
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
    void (async () => {
      await ensureOffscreen();
      sendResponse(await chrome.runtime.sendMessage({ target: 'offscreen', type: msg.type, text: msg.text, base: msg.base, to: msg.to, lang: await lang, userWords: await userWords }));
    })().catch((err: unknown) => sendResponse({ ok: false, error: 'fallo', detail: String(err) }));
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
  ['cp-hilo-traducir', 'Traducir el hilo (solo el autor)', 'traducir', false],
  ['cp-hilo-traducir-resp', 'Traducir el hilo y las respuestas', 'traducir', true],
  ['cp-hilo-resumir', 'Resumir el hilo (solo el autor)', 'resumir', false],
  ['cp-hilo-resumir-resp', 'Resumir el hilo y las respuestas', 'resumir', true],
];
type ThreadReply = { text?: string; url?: string; partial?: boolean; busy?: boolean; error?: string; posts?: number; replies?: number } | null;
const askThread = (id: number, replies: boolean) => chrome.tabs.sendMessage(id, { type: 'hilo', replies }, { frameId: 0 }).catch(() => null) as Promise<ThreadReply>;
// Abre el hilo en una pestaña y lo lee. La cierra si pudo; si no, queda a la vista para ver qué pasó.
async function readInTab(url: string, replies: boolean): Promise<ThreadReply> {
  const opened = (await chrome.tabs.create({ url })).id;
  let res: ThreadReply = null;
  for (let i = 0; i < 40 && !res && opened !== undefined; i++) {
    await new Promise((r) => setTimeout(r, 500));
    res = await askThread(opened, replies);
  }
  if (res?.text && opened !== undefined) await chrome.tabs.remove?.(opened).catch(() => undefined);
  return res;
}
const threadNotice = (res: NonNullable<ThreadReply>, replies: boolean) => {
  const n = res.posts ?? 0;
  return `Leí ${n} ${n === 1 ? 'publicación' : 'publicaciones'} del autor${replies ? ` y ${res.replies ?? 0} ${res.replies === 1 ? 'respuesta' : 'respuestas'}` : ''}${res.partial ? ' (es una parte: el hilo sigue)' : ''}.`;
};
async function openThread(tabId: number, modo: 'traducir' | 'resumir', replies: boolean, link?: string): Promise<void> {
  let res = await askThread(tabId, replies);
  if (res?.busy) return;
  if (!res) return openTools('', modo, { texto: 'No pude leer la página de X. Recargala (F5) y probá de nuevo.', error: true });
  // Clic derecho en el inicio, en un perfil o en una búsqueda: el hilo se abre en una pestaña y se lee ahí.
  const target = statusOf(res.url ?? '') ?? statusOf(link ?? '');
  if (!res.text && !res.error && target) res = await readInTab(target.url, replies);
  if (!res?.text) {
    const why = target || res?.error ? 'No encontré la publicación en la página. Fijate que se vea en X y probá de nuevo.' : 'Hacé clic derecho sobre una publicación de X, o abrila, y probá de nuevo.';
    return openTools(target?.url ?? '', modo, { texto: why, error: true }, { opciones: { hilo: replies ? 'respuestas' : 'autor' } });
  }
  // La página sabe qué se leyó, para poder cambiarlo ahí.
  const url = res.text.split('\n\n')[1];
  await openTools(res.text, modo, { texto: threadNotice(res, replies) }, { link: url, opciones: { hilo: replies ? 'respuestas' : 'autor' } });
}

// Clic derecho: sobre lo seleccionado, un link o la página.
const MENUS: Array<[string, string]> = [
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
    if (tab?.id !== undefined) void openThread(tab.id, thread[2], thread[3], info.linkUrl);
    return;
  }
  const modo = info.menuItemId === 'cp-parafrasear' ? 'parafrasear' : 'traducir';
  void (async () => {
    let texto = info.selectionText ?? '';
    if (texto && tab?.id !== undefined) {
      // El menú recorta los saltos de línea: se pide la selección completa a la pestaña.
      const full = (await chrome.tabs.sendMessage(tab.id, { type: 'selection' }, { frameId: info.frameId ?? 0 }).catch(() => null)) as { text?: string } | null;
      if (full?.text && full.text.trim().length >= texto.trim().length * 0.8) texto = full.text;
    }
    await openTools(texto || info.linkUrl || info.pageUrl || '', modo);
  })();
});

chrome.action.onClicked.addListener(() => {
  void chrome.runtime.openOptionsPage();
});

chrome.runtime.onInstalled.addListener(() => {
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
