// Bloqueador de anuncios, del lado de la página: oculta lo que piden las listas y permite elegir un
// elemento para bloquearlo (clic derecho → «Bloquear este elemento»).
import { BLOCK_ALLOW_KEY, BLOCK_FILTERS_KEY, BLOCK_KEY } from './bloqueo';
import { pageHost } from './sitios';

type Answer = { ok?: boolean; activo?: boolean; selectors?: string[] } | undefined;
export type Ask = (msg: object) => Promise<unknown>;

const HIDE = '{display:none!important}';

// La clase y el id de cada elemento: con eso se piden solo los selectores que le tocan a esta página.
export function keysOf(nodes: Iterable<Element>, seen: Set<string>): string[] {
  const fresh: string[] = [];
  const add = (k: string) => {
    if (!seen.has(k)) {
      seen.add(k);
      fresh.push(k);
    }
  };
  for (const el of nodes) {
    if (el.id) add(`#${el.id}`);
    const cl = el.classList;
    for (let i = 0; i < cl.length; i++) add(`.${cl[i]!}`);
  }
  return fresh;
}

// Un selector que el navegador no entiende anula toda la regla: se prueba de a grupos y se parte el que falla.
export function insertHidden(sheet: Pick<CSSStyleSheet, 'insertRule' | 'cssRules'>, selectors: readonly string[], size = 40): number {
  let ok = 0;
  const put = (group: readonly string[]) => {
    if (!group.length) return;
    try {
      sheet.insertRule(group.join(',') + HIDE, sheet.cssRules.length);
      ok += group.length;
    } catch {
      if (group.length === 1) return;
      const half = group.length >> 1;
      put(group.slice(0, half));
      put(group.slice(half));
    }
  };
  for (let i = 0; i < selectors.length; i += size) put(selectors.slice(i, i + size));
  return ok;
}

// El selector que se propone para un elemento: su id, o la etiqueta con sus clases, o su lugar bajo el padre.
export function selectorOf(el: Element): string {
  const esc = (s: string) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(s) : s.replace(/[^\w-]/g, '\\$&'));
  const tag = el.localName;
  if (el.id && !/\d{4,}/.test(el.id)) return `#${esc(el.id)}`;
  const cls = [...el.classList].filter((c) => !/\d{5,}/.test(c)).slice(0, 3);
  if (cls.length) return tag + cls.map((c) => `.${esc(c)}`).join('');
  const parent = el.parentElement;
  if (!parent || parent === el.ownerDocument.documentElement) return tag;
  const same = [...parent.children].filter((c) => c.localName === tag);
  const nth = same.length > 1 ? `:nth-of-type(${same.indexOf(el) + 1})` : '';
  return `${parent === el.ownerDocument.body ? 'body' : selectorOf(parent)} > ${tag}${nth}`;
}

export function startBlocking(doc: Document, ask: Ask, host: string): { reset(): void } {
  const seen = new Set<string>();
  const done = new Set<string>();
  let style: HTMLStyleElement | null = null;
  let active = true;
  let pending: Element[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let round = 0;

  const sheet = (): CSSStyleSheet | null => {
    if (!style || !style.isConnected) {
      style = doc.createElement('style');
      (doc.head ?? doc.documentElement)?.append(style);
      // Si la página sacó la hoja, se vuelve a poner todo lo que ya se había pedido.
      if (style.sheet && done.size) insertHidden(style.sheet, [...done]);
    }
    return style.sheet;
  };

  const request = async (keys: string[]) => {
    if (!keys.length) return;
    const mine = round;
    const res = (await ask({ type: 'bloqueo-css', host, keys }).catch(() => undefined)) as Answer;
    if (mine !== round || !res?.ok) return;
    if (!res.activo) {
      active = false;
      return;
    }
    const fresh = (res.selectors ?? []).filter((s) => !done.has(s));
    for (const s of fresh) done.add(s);
    const sh = sheet();
    if (sh && fresh.length) insertHidden(sh, fresh);
  };

  // Claves nuevas que ya se vieron y falta pedir.
  let fresh: string[] = [];
  const flush = () => {
    timer = undefined;
    if (!active) return;
    const nodes = pending;
    pending = [];
    for (const n of nodes) {
      // Lo agregado y después sacado antes de llegar acá no hace falta mirarlo.
      if (!n.isConnected) continue;
      fresh = fresh.concat(keysOf([n], seen), keysOf(n.querySelectorAll('[id],[class]'), seen));
    }
    const keys = fresh;
    fresh = [];
    void request(keys);
  };
  // Cuando el navegador esté libre (o a los 300 ms): las páginas que cambian todo el tiempo no se frenan por esto.
  const idle = (doc.defaultView as (Window & { requestIdleCallback?: (fn: () => void, o: { timeout: number }) => number }) | null)?.requestIdleCallback;
  const later = () => {
    if (timer !== undefined) return;
    timer = setTimeout(() => (idle ? idle(flush, { timeout: 300 }) : flush()), 60);
  };
  const queue = (el: Element) => {
    pending.push(el);
    later();
  };

  const observer = new MutationObserver((records) => {
    if (!active) return;
    for (const r of records) {
      if (r.type === 'attributes') {
        // Cambió la clase o el id de un elemento: alcanza con mirar ese elemento, no todo lo que tiene adentro.
        const k = keysOf([r.target as Element], seen);
        if (k.length) {
          fresh = fresh.concat(k);
          later();
        }
      } else for (const n of r.addedNodes) if (n.nodeType === 1) queue(n as Element);
    }
  });

  const begin = () => {
    active = true;
    // «+»: lo propio de este sitio. «*»: lo general que no se puede pedir por clase ni id.
    void request(['+', '*']);
    if (doc.documentElement) {
      queue(doc.documentElement);
      observer.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'id'] });
    }
  };
  begin();

  return {
    reset() {
      round++;
      observer.disconnect();
      seen.clear();
      done.clear();
      style?.remove();
      style = null;
      pending = [];
      fresh = [];
      begin();
    },
  };
}

// El panel para confirmar qué se bloquea.
export function startPicker(doc: Document, ask: Ask, host: string): { open(): void } {
  let target: Element | null = null;
  doc.addEventListener('contextmenu', (e) => {
    target = e.target instanceof Element ? e.target : null;
  }, true);
  let shell: HTMLElement | null = null;

  const close = () => {
    shell?.remove();
    shell = null;
  };

  const open = () => {
    close();
    let el = target;
    if (!el || el === doc.documentElement || el === doc.body) return;
    shell = doc.createElement('div');
    shell.setAttribute('data-navaja-suiza', 'bloquear');
    const root = shell.attachShadow({ mode: 'open' });
    const style = doc.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .marco { position: fixed; z-index: 2147483646; pointer-events: none; background: rgba(217, 48, 37, .25); outline: 2px solid #d93025; }
      .panel { position: fixed; z-index: 2147483647; right: 16px; bottom: 16px; width: 340px; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 12px;
        background: #fff; color: #1b1b1b; border: 1px solid #d0d4d9; border-radius: 10px; box-shadow: 0 6px 24px rgba(0,0,0,.25); font: 14px/1.4 system-ui, sans-serif; }
      b { display: block; margin-bottom: 6px; }
      input { width: 100%; box-sizing: border-box; font: 13px ui-monospace, monospace; padding: 5px 7px; border: 1px solid #d0d4d9; border-radius: 6px; color: inherit; background: #fff; }
      p { margin: 6px 0; color: #5f6368; font-size: 13px; }
      .fila { display: flex; gap: 6px; justify-content: flex-end; flex-wrap: wrap; }
      button { font: inherit; padding: 4px 10px; border: 1px solid #d0d4d9; border-radius: 6px; background: #f1f3f4; color: inherit; cursor: pointer; }
      .si { background: #d93025; border-color: #d93025; color: #fff; font-weight: 600; }
    `;
    const frame = doc.createElement('div');
    frame.className = 'marco';
    const panel = doc.createElement('div');
    panel.className = 'panel';
    const title = doc.createElement('b');
    title.textContent = 'Bloquear este elemento';
    const input = doc.createElement('input');
    input.type = 'text';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Qué se oculta');
    const info = doc.createElement('p');
    const bigger = doc.createElement('button');
    bigger.type = 'button';
    bigger.textContent = 'Agrandar';
    const cancel = doc.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Cancelar';
    const okBtn = doc.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'si';
    okBtn.textContent = 'Bloquear';
    const row = doc.createElement('div');
    row.className = 'fila';
    row.append(bigger, cancel, okBtn);
    panel.append(title, input, info, row);
    root.append(style, frame, panel);

    const matches = (): Element[] => {
      try {
        return [...doc.querySelectorAll(input.value)].filter((m) => m !== shell);
      } catch {
        return [];
      }
    };
    const show = () => {
      const found = matches();
      const first = found[0];
      if (first) {
        const r = first.getBoundingClientRect();
        Object.assign(frame.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      } else frame.style.display = 'none';
      info.textContent = !input.value.trim() ? 'Escribí qué ocultar.' : !found.length ? 'No coincide con nada de esta página.' : found.length === 1 ? `Se oculta 1 elemento en ${host}.` : `Se ocultan ${found.length} elementos en ${host}.`;
      okBtn.disabled = !found.length;
    };
    const pick = (e: Element) => {
      el = e;
      input.value = selectorOf(e);
      bigger.disabled = !e.parentElement || e.parentElement === doc.body;
      show();
    };
    input.addEventListener('input', show);
    bigger.addEventListener('click', () => {
      if (el?.parentElement && el.parentElement !== doc.body) pick(el.parentElement);
    });
    cancel.addEventListener('click', close);
    okBtn.addEventListener('click', () => {
      const selector = input.value.trim();
      close();
      void ask({ type: 'bloqueo-agregar', host, selector });
    });
    panel.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') close();
      if (e.key === 'Enter' && !okBtn.disabled) okBtn.click();
    });
    doc.documentElement.append(shell);
    pick(el);
  };
  return { open };
}

// Arranque en la página.
if (typeof chrome !== 'undefined' && chrome.runtime?.id && typeof document !== 'undefined' && /^(https?:|about:)/.test(location.protocol)) {
  const ask: Ask = (msg) => chrome.runtime.sendMessage(msg);
  const host = pageHost(location);
  const frameHost = location.hostname || host;
  const blocking = startBlocking(document, ask, frameHost);
  const picker = startPicker(document, ask, frameHost);
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'bloqueo-elegir') picker.open();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes[BLOCK_KEY] || changes[BLOCK_ALLOW_KEY] || changes[BLOCK_FILTERS_KEY])) blocking.reset();
  });
}
