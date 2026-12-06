import { wireBack } from './volver';
import { startTemplatesAdmin } from './plantillas-admin';

void startTemplatesAdmin(document, chrome.storage.local, {
  confirm: (msg) => window.confirm(msg),
  google: (msg) => chrome.runtime.sendMessage(msg),
  fetch: (url) => fetch(url),
  prompt: (msg, value) => window.prompt(msg, value),
  download(name, json) {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  },
});
wireBack(document);
