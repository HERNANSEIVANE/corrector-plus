// El contenido de la página «Bloqueador de anuncios» (bloqueador.html).
import { BLOCK_ALLOW_KEY, BLOCK_FILTERS_KEY, BLOCK_KEY, cleanFilters, cleanSettings, LISTS, parseAllowed, validFilter, type BlockSettings, type ListId } from './bloqueo';
import { cleanHost } from './sitios';

type Area = { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> };
export type ListInfo = { armado: string; listas: Array<{ id: string; fuentes: Array<{ nombre: string; fecha: string }>; reglas: number; ocultar: number }> };
export type BlockerDeps = {
  // Le pide al fondo que aplique los cambios; devuelve el error si Chrome no los aceptó.
  apply?: () => Promise<string>;
  lists?: () => Promise<ListInfo | null>;
};

export async function blockerSection(doc: Document, area: Area, say: (msg: string, error?: boolean) => void, deps: BlockerDeps = {}): Promise<HTMLElement> {
  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string>) => {
    const el = Object.assign(doc.createElement(tag), props) as HTMLElementTagNameMap[K];
    el.append(...kids);
    return el;
  };
  let settings = cleanSettings((await area.get(BLOCK_KEY))[BLOCK_KEY]);
  let sites = parseAllowed((await area.get(BLOCK_ALLOW_KEY))[BLOCK_ALLOW_KEY]);
  let filters = cleanFilters((await area.get(BLOCK_FILTERS_KEY))[BLOCK_FILTERS_KEY]);

  const done = async (msg: string) => {
    const error = (await deps.apply?.().catch(() => '')) ?? '';
    if (error) say(`Chrome no aceptó el cambio: ${error}`, true);
    else say(msg);
  };
  const saveSettings = async (next: BlockSettings, msg: string) => {
    settings = next;
    await area.set({ [BLOCK_KEY]: next });
    draw();
    await done(msg);
  };

  const check = (id: string, label: string, help: string, on: boolean, change: (v: boolean) => void) => {
    const box = h('input', { type: 'checkbox', id, checked: on });
    box.addEventListener('change', () => change(box.checked));
    return h('div', { className: 'opcion' }, h('label', {}, box, ' ', h('b', { textContent: label })), help ? h('p', { className: 'ayuda', textContent: help }) : '');
  };

  const options = h('div', { id: 'bloqueo-opciones' });
  const siteList = h('ul', { id: 'bloqueo-sitios' });
  const filterList = h('ul', { id: 'bloqueo-filtros' });

  const draw = () => {
    options.replaceChildren(
      check('bloqueo-activo', 'Bloqueador activado', 'Si lo apagás, no se bloquea ni se oculta nada en ningún sitio.', settings.activo, (v) =>
        void saveSettings({ ...settings, activo: v }, v ? 'Bloqueador activado.' : 'Bloqueador apagado.')),
      ...LISTS.map((l) => {
        const row = check(`bloqueo-${l.id}`, l.title, l.help, settings.listas[l.id], (v) =>
          void saveSettings({ ...settings, listas: { ...settings.listas, [l.id as ListId]: v } }, `${l.title}: ${v ? 'activado' : 'apagado'}.`));
        row.querySelector('input')!.disabled = !settings.activo;
        return row;
      }),
      h('h3', { textContent: 'Personalización' }),
      check('bloqueo-contador', 'Mostrar en el ícono la cantidad de bloqueos de la página', '', settings.contador, (v) =>
        void saveSettings({ ...settings, contador: v }, v ? 'El ícono muestra la cantidad de bloqueos.' : 'El ícono ya no muestra la cantidad.')),
      check('bloqueo-menu', 'Mostrar «Bloquear este elemento» en el menú del clic derecho', '', settings.menu, (v) =>
        void saveSettings({ ...settings, menu: v }, v ? 'Opción agregada al clic derecho.' : 'Opción quitada del clic derecho.')),
    );
    const del = (label: string, on: () => void) => {
      const b = h('button', { type: 'button', className: 'borrar', textContent: 'Borrar' });
      b.setAttribute('aria-label', `Borrar «${label}»`);
      b.addEventListener('click', on);
      return b;
    };
    siteList.replaceChildren(
      ...(sites.length
        ? sites.map((s) => h('li', {}, h('span', { className: 'texto', textContent: s }), del(s, () => void saveSites(sites.filter((x) => x !== s), `${s}: se vuelve a bloquear.`))))
        : [h('li', {}, h('span', { className: 'ayuda', textContent: 'Ninguno: se bloquea en todos los sitios.' }))]),
    );
    filterList.replaceChildren(
      ...(filters.length
        ? filters.map((f) => h('li', {}, h('span', { className: 'texto filtro-propio', textContent: f }), del(f, () => void saveFilters(filters.filter((x) => x !== f), 'Filtro borrado.'))))
        : [h('li', {}, h('span', { className: 'ayuda', textContent: 'Ninguno por ahora.' }))]),
    );
  };

  const saveSites = async (next: string[], msg: string) => {
    sites = [...next].sort();
    await area.set({ [BLOCK_ALLOW_KEY]: sites });
    draw();
    await done(msg);
  };
  const saveFilters = async (next: string[], msg: string) => {
    filters = next;
    await area.set({ [BLOCK_FILTERS_KEY]: filters });
    draw();
    await done(msg);
  };

  const siteInput = h('input', { type: 'text', id: 'bloqueo-sitio-nuevo', placeholder: 'Por ejemplo: www.ejemplo.com' });
  siteInput.setAttribute('aria-label', 'Sitio permitido');
  const siteAdd = h('button', { type: 'button', id: 'bloqueo-agregar-sitio', textContent: 'Agregar sitio' });
  const addSite = () => {
    const site = cleanHost(siteInput.value);
    if (!site) return say('Escribí un sitio, por ejemplo: www.ejemplo.com', true);
    siteInput.value = '';
    void saveSites([...sites.filter((s) => s !== site), site], `Listo: en ${site} no se bloquea nada.`);
  };
  siteAdd.addEventListener('click', addSite);
  siteInput.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') addSite();
  });

  const filterInput = h('input', { type: 'text', id: 'bloqueo-filtro-nuevo', placeholder: 'Por ejemplo: /ads/track/*  o  ejemplo.com##.publicidad' });
  filterInput.setAttribute('aria-label', 'Filtro nuevo');
  filterInput.spellcheck = false;
  const filterAdd = h('button', { type: 'button', id: 'bloqueo-agregar-filtro', textContent: 'Agregar' });
  const addFilter = () => {
    const f = filterInput.value.trim();
    if (!f) return say('Escribí un filtro.', true);
    if (!validFilter(f)) return say(`«${f}» no es un filtro que se pueda usar.`, true);
    if (filters.includes(f)) return say('Ese filtro ya está.', true);
    filterInput.value = '';
    void saveFilters([...filters, f], 'Filtro agregado.');
  };
  filterAdd.addEventListener('click', addFilter);
  filterInput.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') addFilter();
  });

  // Las listas que vienen con esta versión.
  const table = h('table', { id: 'bloqueo-listas' });
  const info = (await deps.lists?.().catch(() => null)) ?? null;
  const date = h('p', { className: 'ayuda' });
  if (info) {
    const fmt = (n: number) => n.toLocaleString('es-AR');
    table.append(
      h('tr', {}, h('th', { textContent: 'Para qué' }), h('th', { textContent: 'Lista' }), h('th', { textContent: 'Reglas' })),
      ...info.listas.map((l) =>
        h('tr', {},
          h('td', { textContent: LISTS.find((x) => x.id === l.id)?.title ?? l.id }),
          h('td', { textContent: l.fuentes.map((f) => f.nombre).join(' + ') }),
          h('td', { textContent: fmt(l.reglas + l.ocultar) }),
        )),
    );
    const [y, m, d] = info.armado.split('-');
    date.textContent = `Listas del ${d}/${m}/${y}. Vienen con la extensión y se renuevan con cada versión nueva.`;
  }
  draw();

  return h(
    'section',
    { id: 'bloqueador', className: 'bloqueador-sec' },
    h('h1', { textContent: 'Bloqueador de anuncios' }),
    h('p', { className: 'ayuda', textContent: 'Elegí qué se bloquea y qué se oculta en las páginas. Todo se resuelve en tu navegador: no se manda a ningún lado qué sitios visitás.' }),
    options,
    h('h3', { textContent: 'Sitios permitidos' }),
    h('p', { className: 'ayuda', textContent: 'En estos sitios no se bloquea nada: vas a ver sus anuncios. También desde la página, con clic derecho: «No bloquear anuncios en este sitio».' }),
    h('div', { className: 'fila' }, siteInput, siteAdd),
    siteList,
    h('h3', { textContent: 'Mis filtros' }),
    h('p', { className: 'ayuda', textContent: 'Filtros propios, con la misma forma que usan los bloqueadores de terceros. Los que agregás con «Bloquear este elemento» aparecen acá.' }),
    h('div', { className: 'fila' }, filterInput, filterAdd),
    filterList,
    h('h3', { textContent: 'Listas de filtros' }),
    date,
    table,
  );
}
