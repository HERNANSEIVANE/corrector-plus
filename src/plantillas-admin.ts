import { cleanHost, parseSites, TEMPLATE_SITES_OFF_KEY } from './sitios';
// Página «Plantillas»: carpetas, buscador, editor con variables, mis datos, importar y exportar.
import { BOOK_KEY, parseAccounts } from './contactos';
import { cleanWords } from './prefs';
import { CONTACT_ACCOUNTS_KEY } from './respaldo';
import { addCountry, countryName, FERIADOS_KEY, holidayName, isoDate, parseOverrides, removeCountry, toggleHoliday, type Overrides } from './feriados';
import { ACCOUNT_KEY } from './respaldo';
import {
  addDays, BUTTON_KEY, formatDate, exportTemplates, mergeTemplates, moveTemplates, newId, parseButtonSites, parseProfile, parseStore, parseTemplatesImport,
  parseUsage, PROFILE_FIELDS, PROFILE_KEY, removeFolder, removeTemplates, renameFolder, render, search, SITE_LABELS, sortTemplates, TEMPLATES_KEY, upsert, USAGE_KEY, VARIABLES,
  type Profile, type Sort, type Store, type Template, type Usage,
} from './plantillas';

export type Area = { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> };
export type AdminDeps = {
  confirm(msg: string): boolean;
  prompt(msg: string, value?: string): string | null;
  download(name: string, json: string): void;
  now?: () => Date;
  // Para bajar los feriados de otros países (date.nager.at).
  fetch?: (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;
  // Habla con el segundo plano de la extensión (cuentas de Google).
  google?: (msg: object) => Promise<unknown>;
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
  let holidays: Overrides = parseOverrides((await area.get(FERIADOS_KEY))[FERIADOS_KEY]);
  const calendars = new Set<() => void>();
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

  // ---- Ventanita encima del editor (respaldo, fecha, día hábil) ----
  const miniBack = h('div', { className: 'fondo-mini', hidden: true });
  const closeMini = () => {
    miniBack.hidden = true;
    miniBack.replaceChildren();
  };
  const mini = (title: string, content: Node[], okText: string, onOk: () => boolean | void, first?: HTMLInputElement) => {
    const box = h('div', { className: 'mini' });
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', title);
    const ok = () => {
      if (onOk() !== false) closeMini();
    };
    box.append(h('h3', { textContent: title }), ...content, h('div', { className: 'fila' }, btn(okText, 'principal insertar', ok), btn('Cancelar', 'cancelar-mini', closeMini)));
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') closeMini();
      if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') {
        e.preventDefault();
        ok();
      }
    });
    miniBack.replaceChildren(box);
    miniBack.hidden = false;
    first?.focus();
    first?.select();
  };

  // Calendario de un mes con los feriados; tocando un día lo marcás o desmarcás como feriado.
  const DOW = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const calendar = (target: () => Date | null) => {
    const today = now();
    let month = new Date(today.getFullYear(), today.getMonth(), 1);
    const wrap = h('div', { className: 'calendario' });
    const draw = () => {
      const t = target();
      const label = month.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
      const title = h('b', { textContent: label[0]!.toUpperCase() + label.slice(1) });
      const prev = btn('‹', 'mes-anterior', () => {
        month = new Date(month.getFullYear(), month.getMonth() - 1, 1);
        draw();
      });
      const next = btn('›', 'mes-siguiente', () => {
        month = new Date(month.getFullYear(), month.getMonth() + 1, 1);
        draw();
      });
      prev.setAttribute('aria-label', 'Mes anterior');
      next.setAttribute('aria-label', 'Mes siguiente');
      const grid = h('div', { className: 'dias' }, ...DOW.map((d) => h('span', { className: 'dow', textContent: d })));
      const lead = (month.getDay() + 6) % 7;
      for (let i = 0; i < lead; i++) grid.append(h('span'));
      const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      const list: string[] = [];
      for (let n = 1; n <= days; n++) {
        const d = new Date(month.getFullYear(), month.getMonth(), n);
        const fer = holidayName(d, holidays);
        const weekend = d.getDay() === 0 || d.getDay() === 6;
        const cls = ['dia', weekend ? 'finde' : '', fer ? 'feriado' : '', isoDate(d) === isoDate(today) ? 'hoy' : '', t && isoDate(d) === isoDate(t) ? 'destino' : ''].filter(Boolean).join(' ');
        const b = btn(String(n), cls);
        b.dataset.fecha = isoDate(d);
        b.title = fer ? `${fer} (tocá para quitarlo)` : weekend ? 'Fin de semana' : 'Tocá para marcarlo como feriado';
        if (weekend) b.disabled = true;
        else
          b.addEventListener('click', () =>
            void (async () => {
              holidays = toggleHoliday(parseOverrides((await area.get(FERIADOS_KEY))[FERIADOS_KEY]), d);
              await area.set({ [FERIADOS_KEY]: holidays });
              for (const c of calendars) c();
            })(),
          );
        grid.append(b);
        if (fer) list.push(`${n}: ${fer}`);
      }
      wrap.replaceChildren(
        h('div', { className: 'mes' }, prev, title, next),
        grid,
        h('p', { className: 'ayuda lista-feriados', textContent: list.length ? `Feriados: ${list.join(' · ')}` : 'Sin feriados este mes.' }),
      );
    };
    calendars.add(draw);
    draw();
    return { el: wrap, redraw: draw, dispose: () => calendars.delete(draw) };
  };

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
        if (v.token === 'saludo') return insert('{{saludo}}');
        // Palabra de respaldo, como en Very Fast: qué poner si no se encuentra el dato.
        const backup = h('input', { type: 'text', className: 'respaldo', placeholder: '(nada)', autocomplete: 'off' });
        mini(
          `Insertar «${v.label}»`,
          [
            h('label', { className: 'campo' }, `Si no se encuentra ${v.token.startsWith('mi ') ? 'el dato' : `el dato del contacto (${v.label.toLowerCase()})`}, poner:`, backup),
            h('p', { className: 'ayuda', textContent: 'Ej.: «amigo» o «estimado». Si lo dejás vacío no se pone nada y se acomoda el espacio: «¿Cómo estás {{nombre}}?» queda «¿Cómo estás?».' }),
          ],
          'Insertar',
          () => {
            const alt = backup.value.replace(/[{}|]/g, '').trim();
            insert(`{{${v.token}${alt ? `|${alt}` : ''}}}`);
          },
          backup,
        );
      });
      b.title = v.help;
      varBar.append(b);
    }
    varBar.append(
      btn('Fecha…', 'var', () => {
        const days = h('input', { type: 'number', className: 'dias-n', min: '0', max: '365', value: '1', inputMode: 'numeric' });
        let business = true;
        const kinds = h('div', { className: 'tipos' });
        const result = h('p', { className: 'resultado' });
        const count = () => Math.max(0, Math.min(365, Math.floor(Number(days.value) || 0)));
        const target = () => addDays(now(), count(), business, holidays);
        const cal = calendar(target);
        const refresh = () => {
          kinds.replaceChildren(
            ...([[true, 'Días hábiles', 'sin fines de semana ni feriados'], [false, 'Días corridos', 'cuenta todos los días']] as const).map(([v, label, sub]) => {
              const b = btn('', `tipo ${v ? 'tipo-habiles' : 'tipo-corridos'}${business === v ? ' activo' : ''}`, () => {
                business = v;
                refresh();
              });
              b.setAttribute('aria-pressed', String(business === v));
              b.append(h('b', { textContent: label }), h('small', { textContent: sub }));
              return b;
            }),
          );
          result.textContent = `Si la usás hoy, pone: «${formatDate(target())}»`;
          cal.redraw();
        };
        days.addEventListener('input', refresh);
        refresh();
        mini(
          'Insertar fecha',
          [h('label', { className: 'campo' }, 'Cuántos días desde el día en que la uses (0 = ese mismo día)', days), kinds, result, cal.el, h('p', { className: 'ayuda', textContent: 'En rojo, los feriados nacionales. Tocá un día para marcarlo o desmarcarlo como feriado (por ejemplo, un día no laborable de tu empresa).' })],
          'Insertar',
          () => {
            const n = count();
            cal.dispose();
            insert(n === 0 ? '{{fecha}}' : `{{fecha +${n} ${business ? 'hábiles' : 'días'}}}`);
          },
          days,
        );
      }),
      btn('Si es día hábil…', 'var', () => {
        const yes = h('input', { type: 'text', className: 'si-texto', autocomplete: 'off', placeholder: 'ej.: hoy' });
        const no = h('input', { type: 'text', className: 'no-texto', autocomplete: 'off', placeholder: 'ej.: el lunes' });
        mini(
          'Texto según el día',
          [
            h('label', { className: 'campo' }, 'Si el día en que la usás es hábil, poner:', yes),
            h('label', { className: 'campo' }, 'Si es fin de semana o feriado, poner:', no),
            h('p', { className: 'ayuda', textContent: 'Día hábil = de lunes a viernes, sin feriados.' }),
          ],
          'Insertar',
          () => insert(`{{si hábil|${yes.value.replace(/[{}|]/g, '')}|${no.value.replace(/[{}|]/g, '')}}}`),
          yes,
        );
      }),
    );

    function update() {
      const ctx = { contact: SAMPLE, me: previewMe(), now: now(), holidays };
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
      h('div', { className: 'campo' }, h('span', { textContent: 'Insertar variable' }), varBar),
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
  // En «Así queda», lo que no cargaste en «Mis datos» se ve como «Tu cargo», «Tu empresa»…
  function previewMe(): Profile {
    return Object.fromEntries(PROFILE_FIELDS.map(([k, label]) => [k, me[k] || `Tu ${label.toLowerCase()}`])) as Profile;
  }
  const myFields = PROFILE_FIELDS.map(([key, label, hint]) => {
    const input = h('input', { type: key === 'email' ? 'email' : 'text', value: me[key], className: `mi-${key}`, autocomplete: 'off', placeholder: hint });
    input.addEventListener('change', () =>
      void (async () => {
        me = { ...me, [key]: input.value.trim() };
        await area.set({ [PROFILE_KEY]: me });
        say('Guardados tus datos.');
      })(),
    );
    return h('label', { className: 'campo' }, label, input);
  });
  let sites = parseButtonSites((await area.get(BUTTON_KEY))[BUTTON_KEY]);
  const siteBoxes = h('div', { className: 'fila sitios' });
  for (const [key, label] of SITE_LABELS) {
    const box = h('input', { type: 'checkbox', className: `sitio-${key}`, checked: sites[key] });
    box.addEventListener('change', () => {
      sites = { ...sites, [key]: box.checked };
      void area.set({ [BUTTON_KEY]: sites }).then(() => say(`Botón ${box.checked ? 'activado' : 'desactivado'} en ${label}.`));
    });
    siteBoxes.append(h('label', { className: 'sitio' }, box, ` ${label}`));
  }
  // Sitios puntuales donde no aparece el botón (el corrector sigue funcionando ahí).
  let offSites = parseSites((await area.get(TEMPLATE_SITES_OFF_KEY))[TEMPLATE_SITES_OFF_KEY], []);
  const offList = h('ul', { className: 'sitios-apagados' });
  const offInput = h('input', { type: 'text', className: 'sitio-nuevo', placeholder: 'Por ejemplo: mail.google.com' });
  offInput.setAttribute('aria-label', 'Sitio donde no mostrar el botón de plantillas');
  const offAdd = h('button', { type: 'button', className: 'agregar-sitio', textContent: 'Agregar' });
  const saveOff = async (next: string[], msg: string) => {
    offSites = [...new Set(next)].sort();
    await area.set({ [TEMPLATE_SITES_OFF_KEY]: offSites });
    drawOff();
    say(msg);
  };
  const drawOff = () => {
    offList.replaceChildren(
      ...(offSites.length
        ? offSites.map((site) => {
            const del = h('button', { type: 'button', className: 'borrar-sitio', textContent: 'Borrar' });
            del.setAttribute('aria-label', `Borrar «${site}»`);
            del.addEventListener('click', () => void saveOff(offSites.filter((x) => x !== site), `El botón vuelve a aparecer en ${site}.`));
            return h('li', {}, h('span', { className: 'texto', textContent: site }), ' ', del);
          })
        : [h('li', { className: 'ayuda', textContent: 'Ninguno.' })]),
    );
  };
  const addOff = () => {
    const site = cleanHost(offInput.value);
    if (!site) return say('Escribí un sitio, por ejemplo: mail.google.com', true);
    offInput.value = '';
    void saveOff([...offSites, site], `Listo: el botón de plantillas no aparece en ${site}.`);
  };
  offAdd.addEventListener('click', addOff);
  offInput.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') addOff();
  });
  drawOff();
  const holidaysCal = calendar(() => null);

  // Países cuyos feriados cuentan. Argentina viene incluida; los otros se bajan de date.nager.at.
  const NAGER = 'https://date.nager.at/api/v3';
  const countriesRow = h('div', { className: 'paises' });
  const countrySelect = h('select', { className: 'agregar-pais' });
  const saveHolidays = async (o: Overrides) => {
    holidays = o;
    await area.set({ [FERIADOS_KEY]: o });
    for (const c of calendars) c();
    drawCountries();
  };
  const yearsAround = () => {
    const y = now().getFullYear();
    return [y - 1, y, y + 1, y + 2];
  };
  const download = async (code: string): Promise<Record<string, string>> => {
    if (!deps.fetch) throw new Error('sin conexión');
    const out: Record<string, string> = {};
    for (const y of yearsAround()) {
      const r = await deps.fetch(`${NAGER}/PublicHolidays/${y}/${code}`);
      if (!r.ok) throw new Error(`no hay datos para ${countryName(code)}`);
      for (const x of (await r.json()) as Array<{ date?: string; localName?: string; global?: boolean; types?: string[] }>) {
        if (!x.date || x.global === false || (x.types && !x.types.includes('Public'))) continue;
        out[x.date] = out[x.date] ? `${out[x.date]} / ${x.localName}` : (x.localName ?? 'Feriado');
      }
    }
    return out;
  };
  const drawCountries = () => {
    countriesRow.replaceChildren(
      ...holidays.paises.map((c) => {
        const x = btn('×', 'quitar-pais', () => void saveHolidays(removeCountry(holidays, c)));
        x.setAttribute('aria-label', `Quitar ${countryName(c)}`);
        return h('span', { className: 'pais', title: c }, countryName(c), x);
      }),
      countrySelect,
    );
  };
  let countryList: Array<[string, string]> | null = null;
  const fillSelect = async () => {
    if (!countryList) {
      try {
        const r = await deps.fetch!(`${NAGER}/AvailableCountries`);
        countryList = ((await r.json()) as Array<{ countryCode: string }>).map((c) => [c.countryCode, countryName(c.countryCode)] as [string, string]);
      } catch {
        countryList = ['AR', 'BO', 'BR', 'CL', 'CO', 'CR', 'EC', 'ES', 'GT', 'HN', 'MX', 'NI', 'PA', 'PE', 'PR', 'PY', 'SV', 'US', 'UY', 'VE'].map((c) => [c, countryName(c)]);
      }
      countryList.sort((a, b) => a[1].localeCompare(b[1], 'es'));
    }
    countrySelect.replaceChildren(
      h('option', { value: '', textContent: '+ Agregar país…' }),
      ...countryList.filter(([c]) => !holidays.paises.includes(c)).map(([c, n]) => h('option', { value: c, textContent: n })),
    );
  };
  countrySelect.addEventListener('focus', () => void fillSelect());
  countrySelect.addEventListener('change', () =>
    void (async () => {
      const code = countrySelect.value;
      countrySelect.value = '';
      if (!code) return;
      say(`Bajando los feriados de ${countryName(code)}…`);
      try {
        const days = code === 'AR' ? {} : await download(code);
        await saveHolidays(addCountry(parseOverrides((await area.get(FERIADOS_KEY))[FERIADOS_KEY]), code, days));
        say(`Listo: se suman los feriados de ${countryName(code)}.`);
      } catch (err) {
        say(`No se pudieron bajar los feriados de ${countryName(code)}: ${(err as Error).message}.`, true);
      }
      void fillSelect();
    })(),
  );
  drawCountries();
  void fillSelect();
  // Si pasó el año, se bajan los feriados que faltan de los países sumados.
  void (async () => {
    const need = holidays.paises.filter((c) => c !== 'AR' && !Object.keys(holidays.otros[c] ?? {}).some((d) => d.startsWith(String(now().getFullYear() + 1))));
    for (const c of need) {
      try {
        const days = await download(c);
        await saveHolidays(addCountry(parseOverrides((await area.get(FERIADOS_KEY))[FERIADOS_KEY]), c, days));
      } catch {
        // Sin conexión: quedan los que ya estaban.
      }
    }
  })();

  // ---- Contactos de Google: varias cuentas, conexión directa ----
  type Reply = { ok?: boolean; error?: string; email?: string; count?: number };
  const google = (msg: object): Promise<Reply> => (deps.google ? (deps.google(msg) as Promise<Reply>) : Promise.resolve({ ok: false, error: 'Sin conexión con la extensión.' }));
  const accountsList = h('ul', { className: 'cuentas' });
  const drawAccounts = async () => {
    const book = parseAccounts((await area.get(BOOK_KEY))[BOOK_KEY]);
    const emails = cleanWords((await area.get(CONTACT_ACCOUNTS_KEY))[CONTACT_ACCOUNTS_KEY]);
    const login = ((await area.get(ACCOUNT_KEY))[ACCOUNT_KEY] as { email?: string } | null | undefined)?.email;
    addAccount.textContent = emails.length ? '+ Sumar contactos de otra cuenta de Google' : '+ Conectar cuenta de Google';
    accountsList.replaceChildren(
      ...emails.map((email) => {
        const a = book[email];
        const info = a?.error
          ? `⚠ ${a.error}`
          : a
            ? `${a.items.length.toLocaleString('es-AR')} contactos · actualizado ${new Date(a.imported).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}`
            : 'Trayendo contactos…';
        const refresh = btn(a?.error ? 'Volver a conectar' : 'Actualizar', 'actualizar-cuenta', () =>
          void (async () => {
            say(`Trayendo los contactos de ${email}…`);
            const r = await google({ type: 'contactsRefresh', email, interactive: true });
            say(r.ok ? `${email}: ${(r.count ?? 0).toLocaleString('es-AR')} contactos.` : (r.error ?? 'No se pudo.'), !r.ok);
            await drawAccounts();
          })(),
        );
        const remove = btn('Quitar', 'peligro quitar-cuenta', () =>
          void (async () => {
            if (!deps.confirm(`¿Quitar ${email}? Se borran de esta extensión los contactos de esa cuenta (en Google no se toca nada).`)) return;
            await google({ type: 'contactsRemove', email });
            await drawAccounts();
            say(`Quitada ${email}.`);
          })(),
        );
        return h('li', {}, h('span', { className: 'texto' }, h('b', { textContent: email }), email === login ? h('span', { className: 'ayuda', textContent: ' · la cuenta con la que entraste' }) : '', h('br'), h('small', { className: a?.error ? 'error' : '', textContent: info })), h('span', { className: 'acciones' }, refresh, remove));
      }),
    );
  };
  const addAccount = btn('+ Conectar cuenta de Google', 'principal conectar-cuenta', () =>
    void (async () => {
      say('Elegí la cuenta en la ventana de Google…');
      const r = await google({ type: 'contactsAdd' });
      say(r.ok ? `Conectada ${r.email}: ${(r.count ?? 0).toLocaleString('es-AR')} contactos.` : (r.error ?? 'No se pudo conectar.'), !r.ok);
      await drawAccounts();
    })(),
  );
  await drawAccounts();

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
    h('li', {}, h('code', { textContent: '{{fecha +2 hábiles}}' }), ' Fecha a 2 días hábiles, sin fines de semana ni feriados («miércoles 9 de diciembre»). ', h('code', { textContent: '{{fecha +3 días}}' }), ' cuenta días corridos y ', h('code', { textContent: '{{fecha}}' }), ' es hoy. Con o sin tilde da igual.'),
    h('li', {}, h('code', { textContent: '{{si hábil|texto|otro texto}}' }), ' Un texto si hoy es día hábil y otro si es fin de semana o feriado.'),
  );

  doc.body.replaceChildren(
    h(
      'div',
      { className: 'pagina' },
      h('aside', {}, h('p', { className: 'volver' }, h('a', { href: 'options.html', textContent: '← Volver a Corrector Plus' })),
        h('p', { className: 'ayuda-link' }, h('a', { href: 'ayuda.html#plantillas', target: '_blank', textContent: '❓ Ayuda' })),
        h('h1', { textContent: 'Plantillas' }), folders, folderTools),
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
          h('p', { className: 'ayuda', textContent: 'Se usan en las variables «mi …» (por ejemplo {{mi cargo}} o {{mi firma}}). Completá solo lo que quieras usar.' }),
          h('div', { className: 'mis-datos' }, ...myFields),
          h('h2', { textContent: 'Botón de plantillas' }),
          h('p', { className: 'ayuda', textContent: 'Dónde aparece el botón azul en los campos de texto.' }),
          siteBoxes,
          h('h3', { textContent: 'Sitios donde no usar plantillas' }),
          h('p', { className: 'ayuda', textContent: 'En estos sitios no aparece el botón (el corrector sigue funcionando). Pegá el sitio o el link, o en la página: clic derecho → «No mostrar plantillas en este sitio». Para apagar todo Corrector Plus en un sitio, está la lista de la configuración.' }),
          h('div', { className: 'fila' }, offInput, offAdd),
          offList,
          h('h2', { textContent: 'Feriados' }),
          h('p', { className: 'ayuda', textContent: 'Se usan para contar días hábiles en las fechas. Cuentan los feriados de todos los países que elijas (Argentina viene incluida). Tocá un día para marcarlo o desmarcarlo.' }),
          countriesRow,
          holidaysCal.el,
          h('h2', { textContent: 'Contactos de Google' }),
          h(
            'p',
            { className: 'ayuda', textContent: 'Completan nombre, cargo y empresa cuando la página no los muestra: un número sin agendar en WhatsApp, un email en Gmail o un perfil de LinkedIn sin cargo. También entienden los nombres agendados con guiones, como «Nombre Apellido - Cargo - Empresa». Podés conectar varias cuentas; se actualizan solas dos veces por día. Solo se leen: la extensión nunca cambia nada en tus contactos.' },
          ),
          accountsList,
          h('div', { className: 'fila' }, addAccount),
          h('h2', { textContent: 'Copia de seguridad' }),
          h('p', { className: 'ayuda', textContent: 'Si entraste con Google (en las Opciones de Corrector Plus), las plantillas se copian solas a tu Google Drive. También podés exportarlas a un archivo.' }),
          h('div', { className: 'fila' }, exportBtn, importLabel),
        ),
      ),
    ),
    overlay,
    miniBack,
  );
  draw();

}
