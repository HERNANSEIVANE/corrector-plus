import { startCorrector, type Ports } from './controller';
import { startTemplates } from './plantillas-ui';
import type { Response } from './engine';
import type { RewriteResult } from './ia';
import { isOff, pageHost, parseSites, SITES_OFF_KEY } from './sitios';
import { TRANSLATE_ERRORS, type TranslateError, type TranslateResult } from './textos';

async function ask(msg: object): Promise<Response | { ok: boolean }> {
  try {
    return (await chrome.runtime.sendMessage(msg)) as Response;
  } catch (err) {
    console.warn('[correctorcillo] no se pudo hablar con el corrector', err);
    return { ok: false, error: 'unavailable' };
  }
}

const ports: Ports = {
  async check(text) {
    const res = await ask({ type: 'check', text });
    return res.ok && 'type' in res && res.type === 'check' ? res.ranges : [];
  },
  async suggest(word) {
    const res = await ask({ type: 'suggest', word });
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
  async rewrite(text, tone) {
    const res = (await ask({ type: 'rewrite', text, tone })) as RewriteResult | { ok: false; error: string; detail?: string };
    if (res.ok && 'text' in res) return res;
    const known = ['sin-ia', 'descargar', 'inventa'] as const;
    const error = !res.ok && (known as readonly string[]).includes(res.error) ? (res.error as (typeof known)[number]) : 'fallo';
    return { ok: false, error, detail: 'detail' in res ? res.detail : undefined };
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
document.addEventListener(
  'contextmenu',
  () => {
    const a = document.activeElement;
    if ((a instanceof HTMLTextAreaElement || a instanceof HTMLInputElement) && a.selectionStart !== null && a.selectionEnd !== null) {
      lastSelection = a.value.slice(a.selectionStart, a.selectionEnd);
    } else lastSelection = document.getSelection()?.toString() ?? '';
  },
  true,
);
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'selection') sendResponse({ text: lastSelection });
});

// En los sitios apagados no arranca nada; si se cambia la lista, se prende o se apaga en el momento.
const host = pageHost(location);
let running: Array<{ stop(): void }> = [];
const start = () => {
  if (running.length) return;
  running = [
    startCorrector(document, ports, undefined, true),
    startTemplates(document, {
      storage: chrome.storage.local,
      openManager: () => void ask({ type: 'openTemplates' }),
      openHelp: () => void ask({ type: 'openHelp' }),
    }),
  ];
};
const apply = (sites: string[]) => {
  if (!isOff(host, sites)) return start();
  for (const r of running) r.stop();
  running = [];
};
void chrome.storage.local.get(SITES_OFF_KEY).then((r) => apply(parseSites(r[SITES_OFF_KEY])));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[SITES_OFF_KEY]) apply(parseSites(changes[SITES_OFF_KEY].newValue));
});
