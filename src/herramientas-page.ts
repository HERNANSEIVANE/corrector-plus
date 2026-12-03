import { startTools } from './herramientas';

void startTools(document, {
  storage: chrome.storage.local,
  hash: location.hash,
  async invented(text, base) {
    const res = (await chrome.runtime.sendMessage({ type: 'invented', text, base }).catch(() => null)) as { ok?: boolean; words?: string[] } | null;
    return res?.ok && Array.isArray(res.words) ? res.words : [];
  },
  async fetchPage(url) {
    // Permiso por sitio, pedido en el momento (con el clic del usuario).
    const granted = await chrome.permissions.request({ origins: [`${url.origin}/*`] });
    if (!granted) return 'sin-permiso';
    const r = await fetch(url, { credentials: 'omit', redirect: 'follow' });
    if (!r.ok) throw new Error(`el sitio respondió ${r.status}`);
    return { bytes: new Uint8Array(await r.arrayBuffer()), contentType: r.headers.get('content-type') };
  },
  copy: (text) => navigator.clipboard.writeText(text),
});
