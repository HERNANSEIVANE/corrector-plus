// Página «Plantillas»: carpetas, buscador, editor con variables, mis datos, importar y exportar.
import {
  BUTTON_KEY, exportTemplates, mergeTemplates, moveTemplates, newId, parseButtonMode, parseProfile, parseStore, parseTemplatesImport,
  parseUsage, PROFILE_KEY, removeFolder, removeTemplates, renameFolder, render, search, sortTemplates, TEMPLATES_KEY, upsert, USAGE_KEY, VARIABLES,
  type Profile, type Sort, type Store, type Template, type Usage,
} from './plantillas';

export type Area = { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> };
export type AdminDeps = {
  confirm(msg: string): boolean;
  prompt(msg: string, value?: string): string | null;
  download(name: string, json: string): void;
  now?: () => Date;
};

const NO_FOLDER = '\u0000sin-carpeta';
const SAMPLE = { nombre: 'Juan', apellido: 'Pérez', cargo: 'Gerente General', empresa: 'ACME S.A.' };

export async function startTemplatesAdmin(doc: Document, area: Area, deps: AdminDeps): Promise<void> {
  const now = deps.now ?? (() => new Date());
  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string>) => {
    const el = Object.assign(doc.createElement(tag), props) as HTMLElementTagNameMap[K];
    el.append(...kids);
    return el;
  };
  const btn = (text: string, cls = '', onClick?: () => void) => {
    const b = h('button', { type: 'button', textContent: text, className: cls });
    if (onClick) b.addEventListener('click', onClick);
    return b;
  };

  const readStore = async () => parseStore((await area.get(TEMPLATES_KEY))[TEMPLATES_KEY]);
  let store: Store = await readStore();
  let usage: Usage = parseUsage((await area.get(USAGE_KEY))[USAGE_KEY]);
  let me: Profile = parseProfile((await area.get(PROFILE_KEY))[PROFILE_KEY]);
  // Se relee antes de guardar: otra pestaña pudo haber cambiado algo.
  const save = async (change: (s: Store) => Store) => {
    store = change(await readStore());
    await area.set({ [TEMPLATES_KEY]: store });
    draw();
  };

  let folder: string | undefined;
  let query = '';
  let sort: Sort = 'uso';
  const selected = new Set<string>();

  const status = h('p', { className: 'estado' });
  status.setAttribute('role', 'status');
  const say = (msg: string, error = false) => {
    status.textContent = msg;
    status.classList.toggle('error', error);
  };

  // ---- Columna de carpetas ----
  const folders = h('nav', { className: 'carpetas' });
  const folderTools = h('div', { className: 'fila herramientas-carpeta' });

  // ---- Barra de arriba ----
  const q = h('input', { type: 'search', placeholder: 'Buscar plantillas', className: 'q', autocomplete: 'off' });
  q.addEventListener('input', () => {
    query = q.value;
    draw();
  });
  const sortSel = h('select', { className: 'orden' }, h('option', { value: 'uso', textContent: 'Más usadas' }), h('option', { value: 'recientes', textContent: 'Recientes' }), h('option', { value: 'nombre', textContent: 'A–Z' }));
  sortSel.setAttribute('aria-label', 'Ordenar');
  sortSel.addEventListener('change', () => {
    sort = sortSel.value as Sort;
    draw();
  });
  const add = btn('+ Nueva plantilla', 'principal nueva', () => edit(null));

  // ---- Selección múltiple ----
  const selBar = h('div', { className: 'fila seleccion' });
  const moveSel = h('select', { className: 'mover' });
  moveSel.setAttribute('aria-label', 'Mover a carpeta');
  moveSel.addEventListener('change', () => {
    const v = moveSel.value;
    moveSel.value = '';
    if (!v) return;
    const to = v === '+' ? deps.prompt('Nombre de la carpeta nueva:')?.trim() : v === NO_FOLDER ? '' : v;
    if (to === undefined || (v === '+' && !to)) return;
    const n = selected.size;
    void save((s) => moveTemplates(s, selected, to)).then(() => {
      selected.clear();
      draw();
      say(`${n} ${n === 1 ? 'plantilla movida' : 'plantillas movidas'} a ${to ? `«${to}»` : 'sin carpeta'}.`);
    });
  });
  const delSel = btn('Borrar seleccionadas', 'peligro borrar-seleccionadas', () => {
    const n = selected.size;
    if (!n || !deps.confirm(`¿Borrar ${n} ${n === 1 ? 'plantilla' : 'plantillas'}?`)) return;
    void save((s) => removeTemplates(s, selected)).then(() => {
      selected.clear();
      draw();
      say(`${n === 1 ? 'Borrada 1 plantilla' : `Borradas ${n} plantillas`}.`);
    });
  });
  const allBox = h('input', { type: 'checkbox', className: 'todas' });
  const selCount = h('span', { className: 'cuantas' });

  const grid = h('div', { className: 'grilla' });

  // ---- Editor ----
  const overlay = h('div', { className: 'fondo-editor', hidden: true });
  const editor = h('div', { className: 'editor' });
  editor.setAttribute('role', 'dialog');
  editor.setAttribute('aria-label', 'Editar plantilla');
  overlay.append(editor);
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) closeEditor();
  });
  const closeEditor = () => {
    overlay.hidden = true;
    editor.replaceChildren();
  };

  function edit(t: Template | null) {
    const isNew = !t;
    const cur: Template = t ?? { id: newId(), name: '', folder: folder && folder !== NO_FOLDER ? folder : '', subject: '', body: '', created: Date.now(), updated: Date.now() };
    const name = h('input', { type: 'text', value: cur.name, className: 'nombre', placeholder: 'Ej.: Conexión vendedores', autocomplete: 'off' });
    const fsel = h('select', { className: 'carpeta' });
    const fillFolders = (value: string) => {
      fsel.replaceChildren(h('option', { value: '', textContent: '(sin carpeta)' }), ...store.folders.map((f) => h('option', { value: f, textContent: f })), h('option', { value: '+', textContent: '+ Carpeta nueva…' }));
      fsel.value = value;
    };
    fillFolders(cur.folder);
    let chosen = cur.folder;
    fsel.addEventListener('change', () => {
      if (fsel.value !== '+') return void (chosen = fsel.value);
      const n = deps.prompt('Nombre de la carpeta nueva:')?.trim();
      if (n) {
        if (!store.folders.includes(n)) store = { ...store, folders: [...store.folders, n] };
        chosen = n;
      }
      fillFolders(chosen);
    });
    const subject = h('input', { type: 'text', value: cur.subject, className: 'asunto', placeholder: 'Solo para emails (Gmail)', autocomplete: 'off' });
    const body = h('textarea', { value: cur.body, className: 'cuerpo', rows: 9, placeholder: 'Hola {{nombre}}, ¿cómo estás?' });
    const backup = h('input', { type: 'text', className: 'respaldo', placeholder: 'ej.: amigo', autocomplete: 'off' });
    const preview = h('div', { className: 'vista-previa' });
    const count = h('p', { className: 'ayuda cuenta' });

    const insert = (token: string) => {
      const start = body.selectionStart ?? body.value.length;
      const end = body.selectionEnd ?? start;
      body.focus();
      body.setRangeText(token, start, end, 'end');
      update();
    };
    const varBar = h('div', { className: 'variables' });
    for (const v of VARIABLES) {
      const b = btn(v.label, 'var', () => {
        const contactVar = ['nombre', 'apellido', 'nombre completo', 'cargo', 'empresa', 'mi nombre', 'mi apellido', 'mi nombre completo'].includes(v.token);
        const alt = contactVar ? backup.value.trim() : '';
        insert(`{{${v.token}${alt ? `|${alt}` : ''}}}`);
      });
      b.title = v.help;
      varBar.append(b);
    }
    varBar.append(
      btn('Fecha…', 'var', () => {
        const raw = deps.prompt('¿Cuántos días hábiles desde hoy? (0 = hoy; para días corridos escribí por ejemplo «3 días»)', '1');
        if (raw === null) return;
        const m = /^\s*(\d{1,3})\s*(d[ií]as?)?\s*$/i.exec(raw);
        if (!m) return say('Escribí un número, por ejemplo 2 o «3 días».', true);
        const n = Number(m[1]);
        insert(n === 0 ? '{{fecha}}' : `{{fecha +${n} ${m[2] ? 'días' : 'hábiles'}}}`);
      }),
      btn('Si es día hábil…', 'var', () => {
        const yes = deps.prompt('Texto si hoy es día hábil (lunes a viernes):', '');
        if (yes === null) return;
        const no = deps.prompt('Texto si es fin de semana:', '');
        if (no === null) return;
        insert(`{{si hábil|${yes}|${no}}}`);
      }),
    );

    function update() {
      const ctx = { contact: SAMPLE, me: me.nombre ? me : { nombre: 'Tu nombre', apellido: 'Tu apellido' }, now: now() };
      const text = render(body.value, ctx);
      preview.textContent = text || 'Acá vas a ver cómo queda, con un contacto de ejemplo (Juan Pérez, Gerente General de ACME S.A.).';
      preview.classList.toggle('vacia', !text);
      const subj = subject.value.trim() ? `Asunto: ${render(subject.value, ctx)}\n\n` : '';
      if (subj) preview.textContent = subj + preview.textContent;
      count.textContent = `${text.length} caracteres${text.length > 200 ? ' · ojo: la nota de invitación de LinkedIn admite 200 (300 con Premium)' : ''}`;
      count.classList.toggle('aviso', text.length > 200);
    }
    body.addEventListener('input', update);
    subject.addEventListener('input', update);
    update();

    const doSave = () =>
      void (async () => {
        if (!body.value.trim()) return say('La plantilla está vacía.', true);
        const t2: Template = { ...cur, name: name.value.trim() || body.value.trim().split('\n')[0]!.slice(0, 40), folder: chosen, subject: subject.value, body: body.value, updated: Date.now() };
        await save((s) => upsert({ ...s, folders: [...new Set([...s.folders, ...store.folders])] }, t2));
        closeEditor();
        say(isNew ? `Creada «${t2.name}».` : `Guardada «${t2.name}».`);
      })();
    const actions = h('div', { className: 'fila acciones-editor' }, btn('Guardar', 'principal guardar', doSave), btn('Cancelar', 'cancelar', closeEditor));
    if (!isNew) {
      actions.append(
        btn('Duplicar', 'duplicar', () => {
          const copy: Template = { ...cur, id: newId(), name: `${name.value.trim() || cur.name} (copia)`, folder: chosen, subject: subject.value, body: body.value, created: Date.now(), updated: Date.now() };
          void save((s) => upsert(s, copy)).then(() => {
            say(`Duplicada como «${copy.name}».`);
            edit(copy);
          });
        }),
        btn('Borrar', 'peligro borrar', () => {
          if (!deps.confirm(`¿Borrar «${cur.name}»?`)) return;
          void save((s) => removeTemplates(s, new Set([cur.id]))).then(() => {
            closeEditor();
            say(`Borrada «${cur.name}».`);
          });
        }),
      );
    }
    editor.replaceChildren(
      h('h2', { textContent: isNew ? 'Nueva plantilla' : 'Editar plantilla' }),
      h('label', { className: 'campo' }, 'Nombre', name),
      h('div', { className: 'dos' }, h('label', { className: 'campo' }, 'Carpeta', fsel), h('label', { className: 'campo' }, 'Asunto (opcional)', subject)),
      h('label', { className: 'campo' }, 'Mensaje', body),
      h('div', { className: 'campo' }, h('span', { textContent: 'Insertar variable' }), varBar, h('label', { className: 'respaldo-l' }, 'Si no se encuentra el dato, poner: ', backup)),
      h('div', { className: 'campo' }, h('span', { textContent: 'Así queda' }), preview, count),
      actions,
    );
    editor.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeEditor();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) doSave();
    });
    overlay.hidden = false;
    (isNew ? body : name).focus();
  }

  // ---- Mis datos y botón ----
  const myName = h('input', { type: 'text', value: me.nombre, className: 'mi-nombre', autocomplete: 'off' });
  const myLast = h('input', { type: 'text', value: me.apellido, className: 'mi-apellido', autocomplete: 'off' });
  const saveMe = () =>
    void (async () => {
      me = { nombre: myName.value.trim(), apellido: myLast.value.trim() };
      await area.set({ [PROFILE_KEY]: me });
      say('Guardados tus datos.');
    })();
  myName.addEventListener('change', saveMe);
  myLast.addEventListener('change', saveMe);
  const mode = h('select', { className: 'modo-boton' }, h('option', { value: 'todos', textContent: 'En todos los sitios' }), h('option', { value: 'principales', textContent: 'Solo en LinkedIn, Gmail y WhatsApp' }), h('option', { value: 'nunca', textContent: 'Nunca (no mostrar el botón)' }));
  mode.value = parseButtonMode((await area.get(BUTTON_KEY))[BUTTON_KEY]);
  mode.addEventListener('change', () => void area.set({ [BUTTON_KEY]: mode.value }).then(() => say('Listo.')));

  // ---- Importar / exportar ----
  const fileIn = h('input', { type: 'file', accept: '.json,application/json', className: 'archivo' });
  fileIn.addEventListener('change', () =>
    void (async () => {
      const f = fileIn.files?.[0];
      fileIn.value = '';
      if (!f) return;
      try {
        const inc = parseTemplatesImport(JSON.parse(await f.text()));
        await save((s) => mergeTemplates(s, inc));
        say(`Importadas ${inc.items.length} plantillas.`);
      } catch (err) {
        say(err instanceof SyntaxError ? 'El archivo no es un JSON válido.' : (err as Error).message, true);
      }
    })(),
  );
  const importLabel = h('label', { className: 'boton' }, 'Importar…', fileIn);
  const exportBtn = btn('Exportar', 'exportar', () => {
    deps.download('plantillas-corrector-plus.json', JSON.stringify(exportTemplates(store), null, 2));
    say(`Exportadas ${store.items.length} plantillas.`);
  });

  function drawFolders() {
    const count = (f: string | undefined) => (f === undefined ? store.items.length : store.items.filter((t) => t.folder === (f === NO_FOLDER ? '' : f)).length);
    const entries: Array<[string, string | undefined]> = [['Todas', undefined], ...store.folders.map((f) => [f, f] as [string, string])];
    if (store.items.some((t) => !t.folder)) entries.push(['Sin carpeta', NO_FOLDER]);
    folders.replaceChildren(
      ...entries.map(([label, value]) => {
        const b = btn('', `carpeta-item${folder === value ? ' activo' : ''}`, () => {
          folder = value;
          selected.clear();
          draw();
        });
        b.append(h('span', { textContent: label }), h('span', { className: 'n', textContent: String(count(value)) }));
        return b;
      }),
      btn('+ Nueva carpeta', 'link nueva-carpeta', () => {
        const n = deps.prompt('Nombre de la carpeta nueva:')?.trim();
        if (!n) return;
        if (store.folders.includes(n)) return say(`Ya existe «${n}».`, true);
        void save((s) => ({ ...s, folders: [...s.folders, n] })).then(() => {
          folder = n;
          draw();
        });
      }),
    );
    folderTools.replaceChildren();
    if (folder !== undefined && folder !== NO_FOLDER) {
      const f = folder;
      folderTools.append(
        btn('Renombrar carpeta', 'renombrar', () => {
          const n = deps.prompt('Nuevo nombre:', f)?.trim();
          if (!n || n === f) return;
          if (store.folders.includes(n)) return say(`Ya existe «${n}».`, true);
          void save((s) => renameFolder(s, f, n)).then(() => {
            folder = n;
            draw();
          });
        }),
        btn('Borrar carpeta', 'peligro borrar-carpeta', () => {
          if (!deps.confirm(`¿Borrar la carpeta «${f}»? Sus plantillas no se borran: quedan sin carpeta.`)) return;
          void save((s) => removeFolder(s, f)).then(() => {
            folder = undefined;
            draw();
          });
        }),
      );
    }
  }

  function drawGrid() {
    const inFolder = folder === undefined ? undefined : folder === NO_FOLDER ? '' : folder;
    const list = sortTemplates(search(store.items, query, inFolder), usage, sort);
    for (const id of selected) if (!store.items.some((t) => t.id === id)) selected.delete(id);
    grid.replaceChildren(
      ...list.map((t) => {
        const box = h('input', { type: 'checkbox', className: 'marca', checked: selected.has(t.id) });
        box.setAttribute('aria-label', `Seleccionar «${t.name}»`);
        box.addEventListener('click', (e) => e.stopPropagation());
        box.addEventListener('change', () => {
          if (box.checked) selected.add(t.id);
          else selected.delete(t.id);
          drawSel(list);
        });
        const uses = usage[t.id]?.n ?? 0;
        const card = h(
          'article',
          { className: 'tarjeta', tabIndex: 0 },
          h('header', {}, h('b', { textContent: t.name || '(sin nombre)' })),
          h('p', { className: 'cuerpo-vista', textContent: t.body }),
          h('footer', {}, h('span', { className: 'en-carpeta', textContent: t.folder ? `📁 ${t.folder}` : 'Sin carpeta' }), h('span', { className: 'usos', textContent: uses ? `${uses} ${uses === 1 ? 'uso' : 'usos'}` : '' }), box),
        );
        card.addEventListener('click', () => edit(t));
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') edit(t);
        });
        return card;
      }),
    );
    if (!list.length) grid.append(h('p', { className: 'ayuda vacio', textContent: store.items.length ? 'Ninguna plantilla coincide.' : 'Todavía no tenés plantillas. Creá la primera con «+ Nueva plantilla» o traelas con «Importar…».' }));
    drawSel(list);
  }

  function drawSel(list: Template[]) {
    selBar.hidden = list.length === 0;
    const n = selected.size;
    selCount.textContent = n ? `${n} ${n === 1 ? 'seleccionada' : 'seleccionadas'}` : 'Seleccionar todas';
    allBox.checked = list.length > 0 && list.every((t) => selected.has(t.id));
    allBox.indeterminate = n > 0 && !allBox.checked;
    moveSel.disabled = delSel.disabled = n === 0;
    moveSel.replaceChildren(h('option', { value: '', textContent: 'Mover a…' }), ...store.folders.map((f) => h('option', { value: f, textContent: f })), h('option', { value: NO_FOLDER, textContent: '(sin carpeta)' }), h('option', { value: '+', textContent: '+ Carpeta nueva…' }));
    allBox.onchange = () => {
      for (const t of list) {
        if (allBox.checked) selected.add(t.id);
        else selected.delete(t.id);
      }
      drawGrid();
    };
  }

  function draw() {
    drawFolders();
    drawGrid();
  }

  selBar.append(h('label', { className: 'todas-l' }, allBox, selCount), moveSel, delSel);

  const varHelp = h(
    'ul',
    { className: 'ayuda-variables' },
    ...VARIABLES.map((v) => h('li', {}, h('code', { textContent: `{{${v.token}}}` }), ` ${v.help}`)),
    h('li', {}, h('code', { textContent: '{{nombre|amigo}}' }), ' Lo que va después de la barra se usa si no se encuentra el dato. Sin respaldo, la variable desaparece y se acomoda el espacio («¿Cómo estás {{nombre}}?» → «¿Cómo estás?»).'),
    h('li', {}, h('code', { textContent: '{{fecha +2 hábiles}}' }), ' Fecha a 2 días hábiles («lunes 7 de diciembre»). También ', h('code', { textContent: '{{fecha +3 días}}' }), ' y ', h('code', { textContent: '{{fecha}}' }), ' (hoy).'),
    h('li', {}, h('code', { textContent: '{{si hábil|texto|otro texto}}' }), ' Un texto si hoy es de lunes a viernes y otro si es fin de semana.'),
  );

  doc.body.replaceChildren(
    h(
      'div',
      { className: 'pagina' },
      h('aside', {}, h('p', { className: 'volver' }, h('a', { href: 'options.html', textContent: '← Volver a Corrector Plus' })), h('h1', { textContent: 'Plantillas' }), folders, folderTools),
      h(
        'main',
        {},
        h('div', { className: 'fila barra' }, q, sortSel, add),
        status,
        selBar,
        grid,
        h(
          'section',
          { className: 'extra' },
          h('h2', { textContent: 'Cómo se usan' }),
          h('p', { className: 'ayuda', textContent: 'En LinkedIn, Gmail, WhatsApp o cualquier campo de texto, hacé clic en el botón azul de plantillas que aparece en la esquina del campo (al lado del contador del corrector). Elegís la plantilla, se completa con los datos del contacto que se encuentran en la página (los podés corregir antes) y se pega donde estaba el cursor.' }),
          h('h3', { textContent: 'Variables' }),
          varHelp,
          h('h2', { textContent: 'Mis datos' }),
          h('p', { className: 'ayuda', textContent: 'Para las variables «mi nombre» y «mi apellido».' }),
          h('div', { className: 'fila' }, h('label', {}, 'Nombre ', myName), h('label', {}, 'Apellido ', myLast)),
          h('h2', { textContent: 'Botón de plantillas' }),
          h('div', { className: 'fila' }, h('label', {}, 'Mostrarlo: ', mode)),
          h('h2', { textContent: 'Copia de seguridad' }),
          h('p', { className: 'ayuda', textContent: 'Las plantillas se guardan solo en esta computadora. Exportalas para tener una copia o pasarlas a otra compu.' }),
          h('div', { className: 'fila' }, exportBtn, importLabel),
        ),
      ),
    ),
    overlay,
  );
  draw();

}
