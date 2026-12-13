// Página «Bloqueador de anuncios»: aparte de la configuración del corrector.
import { blockerSection, type ListInfo } from './bloqueo-ui';
import { wireBack } from './volver';

void (async () => {
  const status = Object.assign(document.createElement('p'), { className: 'estado' });
  status.setAttribute('role', 'status');
  const say = (msg: string, error = false) => {
    status.textContent = msg;
    status.classList.toggle('error', error);
  };
  const section = await blockerSection(document, chrome.storage.local, say, {
    apply: async () => ((await chrome.runtime.sendMessage({ type: 'bloqueo-aplicar' })) as { error?: string } | undefined)?.error ?? '',
    lists: async () => (await fetch(chrome.runtime.getURL('filtros/listas.json'))).json() as Promise<ListInfo>,
  });
  const back = Object.assign(document.createElement('p'), { className: 'volver' });
  back.append(Object.assign(document.createElement('a'), { href: 'options.html', textContent: '← Volver a Navaja Suiza' }));
  const help = Object.assign(document.createElement('p'), { className: 'ayuda-link' });
  help.append(Object.assign(document.createElement('a'), { href: 'ayuda.html#bloqueador', target: '_blank', textContent: '❓ Ayuda' }));
  const main = document.createElement('main');
  main.append(back, help, status, section);
  document.body.replaceChildren(main);
  wireBack(document);
})();
