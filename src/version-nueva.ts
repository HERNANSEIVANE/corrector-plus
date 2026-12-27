// Instalada desde una carpeta, Chrome usa los archivos nuevos en las páginas pero sigue con el segundo plano
// viejo hasta que se recarga la extensión. Si la versión del disco no es la cargada, se ofrece actualizar.
export const REOPEN_KEY = 'reabrirTrasActualizar';
type Deps = { loaded: string; onDisk(): Promise<string>; update(): Promise<void> };

const browser = (): Deps => ({
  loaded: chrome.runtime.getManifest().version,
  onDisk: async () => ((await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json()) as { version: string }).version,
  update: async () => {
    // Al recargar se cierran las páginas de la extensión: el segundo plano nuevo vuelve a abrir esta.
    await chrome.storage.local.set({ [REOPEN_KEY]: location.href });
    chrome.runtime.reload();
  },
});

export async function offerUpdate(doc: Document, deps: Deps = browser()): Promise<void> {
  const next = await deps.onDisk().catch(() => deps.loaded);
  if (next === deps.loaded) return;
  const box = doc.createElement('div');
  box.id = 'version-nueva';
  box.setAttribute('role', 'alert');
  box.style.cssText = 'position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;padding:12px 16px;background:#fff3cd;color:#3d2f00;border-bottom:1px solid #e0c46c;font:15px system-ui,sans-serif';
  const go = doc.createElement('button');
  go.type = 'button';
  go.textContent = 'Actualizar ahora';
  go.style.cssText = 'border:0;border-radius:6px;padding:8px 16px;background:#0b57d0;color:#fff;font:inherit;font-weight:600;cursor:pointer';
  go.addEventListener('click', () => void deps.update());
  box.append(`Chrome sigue usando la versión ${deps.loaded}. Ya está la ${next}:`, go);
  doc.body.prepend(box);
}
