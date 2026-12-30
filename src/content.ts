import { startCorrector, type Ports } from './controller';
import { startTemplates } from './plantillas-ui';
import type { Response } from './engine';
import type { RewriteResult } from './ia';
import type { FixOne } from './corregir';
import { waitReady, type AiReady } from './descarga';
import type { Range } from './check';
import type { CoherenceReply } from './coherencia';
import { isOff, pageHost, parseActive, parseMode, parseSites, runsHere, SITES_MODE_KEY, SITES_OFF_KEY, SITES_ON_KEY } from './sitios';
import { collectThread, progressBox, readPost, statusOf, threadText, visibleText } from './hilos';
import { TRANSLATE_ERRORS, type TranslateError, type TranslateResult } from './textos';

async function ask(msg: object): Promise<Response | { ok: boolean }> {
  try {
    return (await chrome.runtime.sendMessage(msg)) as Response;
  } catch (err) {
    console.warn('[correctorcillo] no se pudo hablar con el corrector', err);
    return { ok: false, error: 'unavailable' };
  }
}

// Quién espera las frases que la IA señala antes de terminar.
let coherenceWaiting: { text: string; early: (ranges: Range[]) => void } | undefined;

const ports: Ports = {
  async check(text) {
    const res = await ask({ type: 'check', text });
    return res.ok && 'type' in res && res.type === 'check' ? res.ranges : [];
  },
  async suggest(word, around) {
    const res = await ask({ type: 'suggest', word, ...around });
    return res.ok && 'type' in res && res.type === 'suggest' ? res.suggestions : [];
  },
  async addWord(word) {
    await ask({ type: 'addWord', word });
  },
  async learn(prev, word, choice, kind) {
    await ask({ type: 'learn', prev, word, choice, kind });
  },
  async accept(prev, word) {
    await ask({ type: 'accept', prev, word });
  },
  async observe(additions) {
    await ask({ type: 'observe', additions });
  },
  async disableRule(rule) {
    await ask({ type: 'disableRule', rule });
  },
  async synonyms(word) {
    const res = (await ask({ type: 'synonyms', word })) as { ok: boolean; synonyms?: string[][] };
    return res.ok && Array.isArray(res.synonyms) ? res.synonyms : [];
  },
  aiReady: (use, show, alive) => waitReady(async () => {
    const r = (await ask({ type: 'aiReady', use })) as unknown as AiReady | undefined;
    return r?.state ? r : undefined;
  }, show, alive),
  async rewrite(text, tone) {
    const res = (await ask({ type: 'rewrite', text, tone })) as RewriteResult | { ok: false; error: string; detail?: string };
    if (res.ok && 'text' in res) return res;
    const known = ['sin-ia', 'descargar', 'inventa'] as const;
    const error = !res.ok && (known as readonly string[]).includes(res.error) ? (res.error as (typeof known)[number]) : 'fallo';
    return { ok: false, error, detail: 'detail' in res ? res.detail : undefined };
  },
  async fix(text, mode) {
    const res = (await ask({ type: 'fix', text, mode })) as FixOne | undefined;
    return res ?? { ok: false, error: 'Corrector Plus no respondió. Recargá la página y probá de nuevo.' };
  },
  async fixModels(model) {
    const res = (await ask({ type: 'fixModels', ...(model ? { model } : {}) })) as { models?: string[]; chosen?: string } | undefined;
    return { models: res?.models ?? [], chosen: res?.chosen ?? 'chrome' };
  },
  warm() {
    void chrome.runtime.sendMessage({ type: 'warm' }).catch(() => undefined);
  },
  async coherence(text, force, early) {
    const waiting = early && { text, early };
    if (waiting) coherenceWaiting = waiting;
    const res = (await ask({ type: 'coherence', text, force })) as CoherenceReply | undefined;
    if (coherenceWaiting === waiting) coherenceWaiting = undefined;
    return res ?? { ok: false, message: 'Corrector Plus no respondió. Recargá la página y probá de nuevo.' };
  },
  async proofread(text) {
    const res = await ask({ type: 'proofread', text });
    return res.ok && 'type' in res && res.type === 'check' ? res.ranges : [];
  },
  async translate(text, to) {
    const res = (await ask({ type: 'translate', text, to })) as TranslateResult | { ok: false; error: string };
    if (res.ok && 'text' in res) return { ok: true, text: res.text };
    const err = !res.ok && res.error in TRANSLATE_ERRORS ? (res.error as TranslateError) : 'fallo';
    return { ok: false, message: TRANSLATE_ERRORS[err] };
  },
  async openTools(text, mode) {
    await ask({ type: 'openTools', text, mode });
  },
};

// Para el menú del clic derecho: la selección completa, con saltos de línea (también dentro de campos).
let lastSelection = '';
// La publicación de X donde se hizo clic derecho (en el inicio o en un perfil, el hilo está en otra página).
let lastPost = '';
let readingThread = false;
document.addEventListener(
  'contextmenu',
  (e) => {
    const post = (e.target as Element | null)?.closest?.('article');
    const read = post && /(?:^|\.)(?:x|twitter)\.com$/.test(location.hostname) ? readPost(post) : null;
    lastPost = read ? `https://x.com/${read.user}/status/${read.id}` : '';
    const a = document.activeElement;
    if ((a instanceof HTMLTextAreaElement || a instanceof HTMLInputElement) && a.selectionStart !== null && a.selectionEnd !== null) {
      lastSelection = a.value.slice(a.selectionStart, a.selectionEnd);
    } else lastSelection = document.getSelection()?.toString() ?? '';
  },
  true,
);
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'coherencePart' && coherenceWaiting && coherenceWaiting.text === msg.text) coherenceWaiting.early(msg.ranges as Range[]);
  if (msg?.type === 'selection') sendResponse({ text: lastSelection });
  if (msg?.type === 'publicacion') sendResponse({ url: statusOf(lastPost)?.url });
  // Hilo de X: si esta página es la de la publicación, se lee; si no, se contesta cuál hay que abrir.
  if (msg?.type === 'hilo') {
    const here = statusOf(location.href);
    if (!here) return void sendResponse({ url: statusOf(lastPost)?.url });
    if (readingThread) return void sendResponse({ busy: true });
    readingThread = true;
    const box = progressBox(document);
    const replies = msg.replies === true;
    void collectThread(document, here.id, { replies, user: here.url.split('/')[3], ...(msg.fresh === true ? { wait: 45_000, settle: 1500 } : {}), onProgress: box.show, stopped: box.stopped })
      .then((t) => sendResponse(t ? { text: threadText(t, here.url, replies), partial: t.partial, posts: t.author.length, replies: t.replies.length } : { error: `${document.querySelectorAll('article').length} publicaciones a la vista`, raw: visibleText(document, here.url) ?? undefined }))
      .catch((err: unknown) => sendResponse({ error: String(err) }))
      .finally(() => {
        readingThread = false;
        box.close();
      });
    return true;
  }
});

// El corrector y las plantillas arrancan solo en los sitios elegidos (ver sitios.ts): en el resto la página
// no carga nada de esto. Dentro de esos sitios, el botón de plantillas mira su propia lista y el corrector,
// la de «no corregir». Si se cambia algo, se prende o se apaga en el momento.
const host = pageHost(location);
let corrector: { stop(): void } | null = null;
let templates: { stop(): void } | null = null;
const KEYS = [SITES_MODE_KEY, SITES_ON_KEY, SITES_OFF_KEY];
const apply = (r: Record<string, unknown>) => {
  const here = runsHere(host, parseMode(r[SITES_MODE_KEY]), parseActive(r[SITES_ON_KEY]));
  if (here) {
    templates ??= startTemplates(document, {
      storage: chrome.storage.local,
      openManager: () => void ask({ type: 'openTemplates' }),
      openHelp: () => void ask({ type: 'openHelp' }),
    });
  } else {
    templates?.stop();
    templates = null;
  }
  if (here && !isOff(host, parseSites(r[SITES_OFF_KEY]))) corrector ??= startCorrector(document, ports, undefined, true);
  else {
    corrector?.stop();
    corrector = null;
  }
};
const load = () => void chrome.storage.local.get(KEYS).then(apply);
load();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && KEYS.some((k) => changes[k])) load();
});
