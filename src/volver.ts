// «← Volver a Corrector Plus»: si ya hay una pestaña con las Opciones abierta, va a esa y cierra esta
// (así no se juntan pestañas repetidas); si no, abre las Opciones en esta misma pestaña.
export function wireBack(doc: Document): void {
  doc.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('.volver a');
    if (!a) return;
    e.preventDefault();
    void (async () => {
      const url = chrome.runtime.getURL('options.html');
      try {
        const here = await chrome.tabs.getCurrent?.();
        const open = (await chrome.runtime.getContexts?.({ contextTypes: ['TAB'], documentUrls: [url] }))?.find(
          (c) => c.tabId !== undefined && c.tabId !== here?.id,
        );
        if (open?.tabId !== undefined && chrome.tabs.update) {
          await chrome.tabs.update(open.tabId, { active: true });
          if (here?.id !== undefined) await chrome.tabs.remove?.(here.id);
          return;
        }
      } catch {
        // Sin esas funciones (navegador viejo): se navega igual.
      }
      doc.location.href = url;
    })();
  });
}
