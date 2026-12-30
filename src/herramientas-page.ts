import { wireBack } from './volver';
import type { Range } from './check';
import type { FixOne } from './corregir';
import { readImageText } from './ocr';
import { startTools } from './herramientas';
import { offerUpdate } from './version-nueva';
import { downloadBlob, exportPdf, readFile } from './archivos';

void startTools(document, {
  storage: chrome.storage.local,
  hash: location.hash,
  async invented(text, base) {
    const res = (await chrome.runtime.sendMessage({ type: 'invented', text, base }).catch(() => null)) as { ok?: boolean; words?: string[] } | null;
    return res?.ok && Array.isArray(res.words) ? res.words : [];
  },
  async fetchPage(url) {
    // Permiso por sitio, pedido en el momento (con el clic del usuario).
    const origins = { origins: [`${url.origin}/*`] };
    const granted = (await chrome.permissions.contains?.(origins)) || (await chrome.permissions.request(origins));
    if (!granted) return 'sin-permiso';
    const r = await fetch(url, { credentials: 'omit', redirect: 'follow' });
    if (!r.ok) throw new Error(`el sitio respondió ${r.status}`);
    return { bytes: new Uint8Array(await r.arrayBuffer()), contentType: r.headers.get('content-type') };
  },
  async readThread(url, replies) {
    const res = (await chrome.runtime.sendMessage({ type: 'readThread', text: url, replies }).catch(() => null)) as { text?: string; notice?: string } | null;
    return { text: res?.text, notice: res?.notice ?? 'No pude leer el hilo. Probá de nuevo.' };
  },
  readImage: (url) => readImageText(url, chrome.runtime.getURL('ocr/')),
  async guessLanguage(text) {
    const [best] = (await chrome.i18n.detectLanguage(text)).languages;
    return best && best.language !== 'und' ? best.language.split('-')[0]!.toLowerCase() : null;
  },
  // Revisar errores: el mismo corrector que en los campos (con el idioma, el diccionario y las reglas del usuario).
  async check(text) {
    const res = (await chrome.runtime.sendMessage({ type: 'check', text }).catch(() => null)) as { ok?: boolean; ranges?: Range[] } | null;
    return res?.ok && Array.isArray(res.ranges) ? res.ranges : [];
  },
  async suggest(word) {
    const res = (await chrome.runtime.sendMessage({ type: 'suggest', word }).catch(() => null)) as { ok?: boolean; suggestions?: string[] } | null;
    return res?.ok && Array.isArray(res.suggestions) ? res.suggestions : [];
  },
  async fix(text, mode) {
    const res = (await chrome.runtime.sendMessage({ type: 'fix', text, mode }).catch(() => null)) as FixOne | null;
    return res ?? { ok: false, error: 'Corrector Plus no respondió' };
  },
  async fixModels(model) {
    const res = (await chrome.runtime.sendMessage({ type: 'fixModels', ...(model ? { model } : {}) }).catch(() => null)) as { models?: string[]; chosen?: string } | null;
    return { models: res?.models ?? [], chosen: res?.chosen ?? 'chrome' };
  },
  async proofread(text) {
    const res = (await chrome.runtime.sendMessage({ type: 'proofread', text }).catch(() => null)) as { ok?: boolean; ranges?: Range[] } | null;
    return res?.ok && Array.isArray(res.ranges) ? res.ranges : [];
  },
  copy: (text) => navigator.clipboard.writeText(text),
  readFile: (file) => readFile(file, { pdfWorker: chrome.runtime.getURL('pdf.worker.min.mjs') }),
  async exportPdf(text, fileName) {
    await exportPdf(text, { fileName, save: downloadBlob(document) });
  },
});
wireBack(document);
void offerUpdate(document);
