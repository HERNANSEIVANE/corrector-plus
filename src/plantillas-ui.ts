import { cornerSpot, visibleRect } from './corner';
import { porCuadro } from './cuadro';
import { isOff, pageHost, parseSites, TEMPLATE_SITES_OFF_KEY } from './sitios';
// Botón de plantillas en el campo donde escribís: elegís una, se completa con los datos del contacto y se pega.
import { detect, siteOf, subjectField } from './contacto';
import { BOOK_KEY, contactKey, lookup, mergeContact, parseBook, parseSaved, SAVED_KEY } from './contactos';
import { editableHost } from './field';
import { FERIADOS_KEY, parseOverrides } from './feriados';
import {
  BUTTON_KEY, countUse, parseButtonSites, parseProfile, parseStore, parseUsage, PROFILE_KEY, render, search, sortTemplates, TEMPLATES_KEY, USAGE_KEY,
  type Contact, type Store, type Template,
} from './plantillas';

export type Area = { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> };
export type TemplateDeps = { storage: Area; openManager(): void; openHelp?(): void; now?: () => Date };

type Saved = { start: number; end: number } | Range | null;

const SIZE = 22;
const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.boton { position: fixed; z-index: 2147483646; width: ${SIZE}px; height: ${SIZE}px; border-radius: 50%; border: 0; padding: 0; cursor: pointer;
  background: #0b57d0; color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
.boton:hover { background: #0842a0; }
.boton svg { width: 14px; height: 14px; }
.panel { position: fixed; z-index: 2147483647; width: 380px; max-width: calc(100vw - 16px); background: #fff; color: #202124; border: 1px solid #dadce0;
  border-radius: 10px; box-shadow: 0 6px 24px rgba(0,0,0,.2); font: 13px/1.4 system-ui, sans-serif; display: flex; flex-direction: column; text-align: left; }
.arriba { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-bottom: 1px solid #e8eaed; }
.arriba b { flex: 1; font-size: 14px; }
.link { border: 0; background: none; color: #0b57d0; cursor: pointer; font: inherit; padding: 0; }
.x { border: 0; background: none; cursor: pointer; font-size: 18px; color: #5f6368; line-height: 1; padding: 0 2px; }
.para { padding: 6px 10px; border-bottom: 1px solid #f1f3f4; display: grid; grid-template-columns: 1fr 1fr; gap: 4px 6px; }
.para label { display: flex; flex-direction: column; font-size: 10px; color: #5f6368; text-transform: uppercase; letter-spacing: .02em; }
input { font: 13px system-ui, sans-serif; color: #202124; background: #fff; border: 1px solid #dadce0; border-radius: 5px; padding: 4px 6px; width: 100%; outline: none; }
input:focus { border-color: #0b57d0; }
.buscar { padding: 6px 10px 2px; }
.arriba, .para, .buscar, .carpetas, .guardar-fila { flex-shrink: 0; }
.guardar-fila { display: flex; align-items: center; gap: 10px; padding: 4px 10px 6px; border-bottom: 1px solid #f1f3f4; }
.guardar-fila[hidden] { display: none; }
.guardar-contacto { font: inherit; font-size: 12px; padding: 3px 10px; border-radius: 6px; border: 1px solid #0b57d0; background: #0b57d0; color: #fff; cursor: pointer; }
.guardar-contacto:disabled { background: transparent; color: #1e7b34; border-color: transparent; cursor: default; padding-left: 0; }
.olvidar-contacto { font-size: 12px; }
.carpetas { display: flex; gap: 4px; padding: 4px 10px 6px; overflow-x: auto; scrollbar-width: none; }
.chip { border: 1px solid #dadce0; background: #fff; color: #3c4043; border-radius: 12px; padding: 2px 9px; cursor: pointer; white-space: nowrap; font: 12px system-ui, sans-serif; }
.chip.activo { background: #0b57d0; border-color: #0b57d0; color: #fff; }
.lista { overflow: auto; border-top: 1px solid #f1f3f4; flex: 1 1 auto; min-height: 80px; }
.item { padding: 7px 10px; border-bottom: 1px solid #f1f3f4; cursor: pointer; }
.item.sel, .item:hover { background: #e8f0fe; }
.item b { display: block; }
.item .vista { color: #5f6368; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
.item .meta { color: #80868b; font-size: 11px; }
.vacio { padding: 14px 10px; color: #5f6368; }
`;

const ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3h10l4 4v14H5zM14 4v4h4M8 11h8v1.6H8zm0 3.5h8v1.6H8zm0 3.5h5v1.6H8z"/></svg>';

// Pega el texto donde estaba el cursor. En editores (LinkedIn, WhatsApp, Gmail) se simula un «pegar», que es lo que
// cada editor sabe manejar; si nadie lo atiende, se inserta como si se escribiera.
export function insertText(field: Element, saved: Saved, text: string): void {
  const doc = field.ownerDocument;
  (field as HTMLElement).focus();
  if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
    const s = saved && !(saved instanceof Range) ? saved : { start: field.value.length, end: field.value.length };
    field.setSelectionRange(s.start, s.end);
    if (!(typeof doc.execCommand === 'function' && doc.execCommand('insertText', false, text))) {
      field.setRangeText(text, s.start, s.end, 'end');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }
  const sel = doc.getSelection();
  if (sel) {
    let range: Range;
    if (saved instanceof Range && field.contains(saved.startContainer)) range = saved;
    else {
      range = doc.createRange();
      range.selectNodeContents(field);
      range.collapse(false);
    }
    sel.removeAllRanges();
    sel.addRange(range);
  }
  let handled = false;
  try {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    const ev = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true });
    field.dispatchEvent(ev);
    handled = ev.defaultPrevented;
  } catch {
    handled = false;
  }
  if (!handled && typeof doc.execCommand === 'function') doc.execCommand('insertText', false, text);
}

const isMultiline = (el: Element) => !(el instanceof HTMLInputElement);

export function startTemplates(doc: Document, deps: TemplateDeps) {
  const win = doc.defaultView!;
  const now = deps.now ?? (() => new Date());
  let field: Element | null = null;
  let saved: Saved = null;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  const shell = doc.createElement('corrector-plus-plantillas');
  shell.setAttribute('data-correctorcillo', 'off');
  const root = shell.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = CSS;
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'boton';
  button.title = 'Corrector Plus: plantillas';
  button.setAttribute('aria-label', 'Plantillas');
  button.innerHTML = ICON;
  button.hidden = true;
  root.append(style, button);
  let panel: HTMLElement | null = null;
  // Las teclas que se escriben en el panel no tienen que llegar a los atajos de la página (Gmail, LinkedIn).
  for (const t of ['keydown', 'keyup', 'keypress', 'input', 'paste', 'copy', 'cut']) root.addEventListener(t, (e) => e.stopPropagation());

  const mounted = () => {
    if (!shell.isConnected) (doc.body ?? doc.documentElement).append(shell);
  };

  const place = () => {
    if (!field) return;
    const r = visibleRect(field);
    const off = r.width < 120 || r.height < 18 || r.bottom < 0 || r.top > win.innerHeight;
    // Al lado del contador del corrector, que va en la esquina (o afuera del campo si el texto llega ahí).
    const spot = cornerSpot(field);
    button.style.display = off || spot.hidden ? 'none' : 'flex';
    button.style.left = `${spot.right - SIZE * 2 - 6}px`;
    button.style.top = `${spot.top}px`;
    if (panel) {
      const w = Math.min(380, win.innerWidth - 16);
      panel.style.left = `${Math.max(8, Math.min(r.right - w, win.innerWidth - w - 8))}px`;
      const below = win.innerHeight - r.bottom - 8;
      const above = r.top - 8;
      if (below >= 320 || below >= above) {
        panel.style.top = `${r.bottom + 6}px`;
        panel.style.bottom = '';
        panel.style.maxHeight = `${Math.max(200, Math.min(520, below - 6))}px`;
      } else {
        panel.style.top = '';
        panel.style.bottom = `${win.innerHeight - r.top + 6}px`;
        panel.style.maxHeight = `${Math.max(200, Math.min(520, above - 6))}px`;
      }
    }
  };

  const allowedHere = async () => {
    const off = parseSites((await deps.storage.get(TEMPLATE_SITES_OFF_KEY))[TEMPLATE_SITES_OFF_KEY]);
    if (isOff(pageHost(doc.location), off)) return false;
    const sites = parseButtonSites((await deps.storage.get(BUTTON_KEY))[BUTTON_KEY]);
    const site = siteOf(doc.location.hostname);
    return site === 'otro' ? sites.otros : sites[site];
  };

  const show = async (el: Element) => {
    clearTimeout(hideTimer);
    if (field === el && !button.hidden) return;
    if (!(await allowedHere())) return;
    if (panel && field !== el) closePanel();
    field = el;
    mounted();
    button.hidden = false;
    place();
  };

  const hide = () => {
    closePanel();
    button.hidden = true;
    field = null;
  };

  const remember = () => {
    if (!field) return;
    if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
      saved = { start: field.selectionStart ?? field.value.length, end: field.selectionEnd ?? field.value.length };
      return;
    }
    const sel = doc.getSelection();
    const r = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
    saved = r && field.contains(r.startContainer) ? r.cloneRange() : null;
  };

  const onKeyOutside = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && panel) {
      e.stopPropagation();
      closePanel(true);
    }
  };
  const onDownOutside = (e: Event) => {
    if (e.composedPath().includes(shell)) return;
    closePanel();
  };

  function closePanel(refocus = false) {
    if (!panel) return;
    panel.remove();
    panel = null;
    doc.removeEventListener('keydown', onKeyOutside, true);
    doc.removeEventListener('mousedown', onDownOutside, true);
    if (refocus && field) insertNothing(field);
  }

  // Devuelve el foco al campo sin tocar el texto.
  const insertNothing = (el: Element) => {
    (el as HTMLElement).focus();
    if (saved instanceof Range) {
      const sel = doc.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(saved);
    } else if (saved && (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement)) el.setSelectionRange(saved.start, saved.end);
  };

  const openPanel = async () => {
    if (panel) return closePanel(true);
    if (!field) return;
    remember();
    const target = field;
    const got = await deps.storage.get(TEMPLATES_KEY);
    const store: Store = parseStore(got[TEMPLATES_KEY]);
    const usage = parseUsage((await deps.storage.get(USAGE_KEY))[USAGE_KEY]);
    const me = parseProfile((await deps.storage.get(PROFILE_KEY))[PROFILE_KEY]);
    const holidays = parseOverrides((await deps.storage.get(FERIADOS_KEY))[FERIADOS_KEY]);
    const found = detect(target);
    // Lo que falta se completa con los contactos de Google importados (si los hay).
    const detected: Contact = mergeContact(found.contact, lookup(parseBook((await deps.storage.get(BOOK_KEY))[BOOK_KEY]), found.keys));
    // Si lo corregiste y guardaste antes, manda lo guardado.
    const key = contactKey(found.keys);
    const savedContact = key ? parseSaved((await deps.storage.get(SAVED_KEY))[SAVED_KEY])[key] : undefined;
    const contact: Contact = { ...(savedContact ?? detected) };
    if (field !== target) return;

    const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string>) => {
      const e = Object.assign(doc.createElement(tag), props) as HTMLElementTagNameMap[K];
      e.append(...kids);
      return e;
    };
    const p = h('div', { className: 'panel' });
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Plantillas');
    const manage = h('button', { type: 'button', className: 'link', textContent: 'Administrar' });
    manage.addEventListener('click', () => {
      closePanel();
      deps.openManager();
    });
    const help = h('button', { type: 'button', className: 'link ayuda-btn', textContent: 'Ayuda' });
    help.addEventListener('click', () => {
      closePanel();
      deps.openHelp?.();
    });
    const x = h('button', { type: 'button', className: 'x', textContent: '×' });
    x.setAttribute('aria-label', 'Cerrar');
    x.addEventListener('click', () => closePanel(true));
    p.append(h('div', { className: 'arriba' }, h('b', { textContent: 'Plantillas' }), ...(deps.openHelp ? [help] : []), manage, x));

    // Para quién: lo detectado en la página, corregible a mano.
    const inputs = {} as Record<keyof Contact, HTMLInputElement>;
    const para = h('div', { className: 'para' });
    for (const [k, label] of [['nombre', 'Nombre'], ['apellido', 'Apellido'], ['cargo', 'Cargo'], ['empresa', 'Empresa']] as const) {
      const i = h('input', { type: 'text', value: contact[k], autocomplete: 'off', spellcheck: false });
      i.className = `para-${k}`;
      i.addEventListener('input', () => {
        contact[k] = i.value;
        draw();
        refreshSave();
      });
      inputs[k] = i;
      para.append(h('label', {}, label, i));
    }
    p.append(para);
    // Guardar lo corregido para la próxima vez que le escribas a esta persona.
    let stored: Contact | undefined = savedContact;
    const saveBtn = h('button', { type: 'button', className: 'guardar-contacto' });
    const forget = h('button', { type: 'button', className: 'link olvidar-contacto', textContent: 'Volver a lo de la página' });
    const saveRow = h('div', { className: 'guardar-fila' }, saveBtn, forget);
    const same = (a: Contact | undefined, b: Contact) => !!a && a.nombre === b.nombre && a.apellido === b.apellido && a.cargo === b.cargo && a.empresa === b.empresa;
    const refreshSave = () => {
      saveRow.hidden = !key;
      const done = same(stored, contact);
      saveBtn.textContent = done ? '✓ Guardado para este contacto' : 'Guardar datos de este contacto';
      saveBtn.disabled = done;
      forget.hidden = !stored;
    };
    saveBtn.addEventListener('click', () =>
      void (async () => {
        if (!key) return;
        const all = parseSaved((await deps.storage.get(SAVED_KEY))[SAVED_KEY]);
        all[key] = { ...contact };
        await deps.storage.set({ [SAVED_KEY]: all });
        stored = { ...contact };
        refreshSave();
      })(),
    );
    forget.addEventListener('click', () =>
      void (async () => {
        if (!key) return;
        const all = parseSaved((await deps.storage.get(SAVED_KEY))[SAVED_KEY]);
        delete all[key];
        await deps.storage.set({ [SAVED_KEY]: all });
        stored = undefined;
        Object.assign(contact, detected);
        for (const k of Object.keys(inputs) as Array<keyof Contact>) inputs[k].value = contact[k];
        draw();
        refreshSave();
      })(),
    );
    p.append(saveRow);
    refreshSave();

    const q = h('input', { type: 'search', placeholder: 'Buscar plantilla…', autocomplete: 'off', spellcheck: false, className: 'q' });
    p.append(h('div', { className: 'buscar' }, q));
    const chips = h('div', { className: 'carpetas' });
    // La rueda del mouse corre las carpetas de costado.
    chips.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      chips.scrollLeft += e.deltaY;
      e.preventDefault();
    });
    p.append(chips);
    const list = h('div', { className: 'lista' });
    list.setAttribute('role', 'listbox');
    p.append(list);

    let folder: string | undefined;
    let shown: Template[] = [];
    let current = 0;

    const use = async (t: Template) => {
      const text = render(t.body, { contact, me, now: now(), holidays });
      closePanel();
      insertText(target, saved, text);
      const subj = t.subject.trim() ? subjectField(target) : null;
      if (subj && !subj.value.trim()) {
        subj.value = render(t.subject, { contact, me, now: now(), holidays });
        subj.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const u = parseUsage((await deps.storage.get(USAGE_KEY))[USAGE_KEY]);
      await deps.storage.set({ [USAGE_KEY]: countUse(u, t.id, Date.now()) });
    };

    const mark = () => {
      [...list.children].forEach((c, i) => c.classList.toggle('sel', i === current));
      list.children[current]?.scrollIntoView?.({ block: 'nearest' });
    };

    function draw() {
      chips.replaceChildren();
      if (store.folders.length) {
        for (const [label, value] of [['Todas', undefined] as const, ...store.folders.map((f) => [f, f] as const)]) {
          const c = h('button', { type: 'button', className: `chip${folder === value ? ' activo' : ''}`, textContent: label });
          c.addEventListener('mousedown', (e) => e.preventDefault());
          c.addEventListener('click', () => {
            folder = value;
            current = 0;
            draw();
          });
          chips.append(c);
        }
      }
      shown = sortTemplates(search(store.items, q.value, folder), usage, 'uso');
      list.replaceChildren();
      if (!store.items.length) {
        const add = h('button', { type: 'button', className: 'link', textContent: 'Crear mis plantillas' });
        add.addEventListener('click', () => {
          closePanel();
          deps.openManager();
        });
        list.append(h('div', { className: 'vacio' }, 'Todavía no tenés plantillas. ', add));
        return;
      }
      if (!shown.length) list.append(h('div', { className: 'vacio', textContent: 'Ninguna plantilla coincide.' }));
      shown.forEach((t, i) => {
        const text = render(t.body, { contact, me, now: now(), holidays });
        const item = h('div', { className: 'item' }, h('b', { textContent: t.name || '(sin nombre)' }), h('div', { className: 'vista', textContent: text }));
        item.append(h('div', { className: 'meta', textContent: `${t.folder ? `${t.folder} · ` : ''}${text.length} caracteres` }));
        item.setAttribute('role', 'option');
        item.addEventListener('mousedown', (e) => e.preventDefault());
        item.addEventListener('mouseenter', () => {
          current = i;
          mark();
        });
        item.addEventListener('click', () => void use(t));
        list.append(item);
      });
      current = Math.min(current, Math.max(0, shown.length - 1));
      mark();
    }

    q.addEventListener('input', () => {
      current = 0;
      draw();
    });
    p.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePanel(true);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        current = Math.max(0, Math.min(shown.length - 1, current + (e.key === 'ArrowDown' ? 1 : -1)));
        mark();
      } else if (e.key === 'Enter' && (e.target === q || !(e.target instanceof HTMLInputElement))) {
        e.preventDefault();
        const t = shown[current];
        if (t) void use(t);
      }
    });

    panel = p;
    root.append(p);
    draw();
    place();
    doc.addEventListener('keydown', onKeyOutside, true);
    doc.addEventListener('mousedown', onDownOutside, true);
    q.focus();
  };

  button.addEventListener('mousedown', (e) => e.preventDefault());
  button.addEventListener('click', (e) => {
    e.preventDefault();
    void openPanel();
  });

  const onFocusIn = (e: Event) => {
    const t = e.composedPath()[0];
    if (!(t instanceof Element) || e.composedPath().includes(shell)) return;
    const el = editableHost(t);
    if (el && isMultiline(el)) void show(el);
  };
  const onFocusOut = () => {
    // Si el foco va al panel no se esconde nada.
    hideTimer = setTimeout(() => {
      if (panel) return;
      const a = doc.activeElement;
      if (a === shell || (field && (a === field || field.contains(a)))) return;
      hide();
    }, 150);
  };
  // Solo si el botón está a la vista, y una vez por cuadro: esto corre con cada tecla y cada desplazamiento.
  const move = porCuadro(win, () => place());
  const onMove = () => {
    if (field) move();
  };

  const cap = { capture: true };
  doc.addEventListener('focusin', onFocusIn, cap);
  doc.addEventListener('focusout', onFocusOut, cap);
  doc.addEventListener('input', onMove, cap);
  win.addEventListener('scroll', onMove, cap);
  win.addEventListener('resize', onMove);

  return {
    open: openPanel,
    stop() {
      hide();
      shell.remove();
      doc.removeEventListener('focusin', onFocusIn, cap);
      doc.removeEventListener('focusout', onFocusOut, cap);
      doc.removeEventListener('input', onMove, cap);
      win.removeEventListener('scroll', onMove, cap);
      win.removeEventListener('resize', onMove);
    },
  };
}
