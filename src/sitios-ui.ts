// Lista de sitios donde no se usa el corrector, las plantillas o ninguno de los dos. La misma lista
// aparece en la configuración y en la página de plantillas. Se guarda como dos listas: los sitios sin
// corrector (SITES_OFF_KEY) y los sitios sin botón de plantillas (TEMPLATE_SITES_OFF_KEY).
import { cleanHost, parseActive, parseMode, parseSites, SITES_MODE_KEY, SITES_OFF_KEY, SITES_ON_KEY, TEMPLATE_SITES_OFF_KEY, type SitesMode } from './sitios';

type Area = { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> };
export type SiteMode = 'corrector' | 'plantillas' | 'ambos';

export const MODES: Array<[SiteMode, string]> = [
  ['ambos', 'No usar ninguno de los dos'],
  ['corrector', 'No usar el corrector'],
  ['plantillas', 'No usar las plantillas'],
];
const LABEL: Record<SiteMode, string> = { ambos: 'ni el corrector ni las plantillas', corrector: 'el corrector', plantillas: 'las plantillas' };

export type SiteRow = { site: string; mode: SiteMode };

export function rowsOf(noCorrector: readonly string[], noTemplates: readonly string[]): SiteRow[] {
  const all = [...new Set([...noCorrector, ...noTemplates])].sort();
  return all.map((site) => ({
    site,
    mode: noCorrector.includes(site) && noTemplates.includes(site) ? 'ambos' : noCorrector.includes(site) ? 'corrector' : 'plantillas',
  }));
}

export function listsOf(rows: readonly SiteRow[]): { noCorrector: string[]; noTemplates: string[] } {
  return {
    noCorrector: rows.filter((r) => r.mode !== 'plantillas').map((r) => r.site).sort(),
    noTemplates: rows.filter((r) => r.mode !== 'corrector').map((r) => r.site).sort(),
  };
}

export async function sitesSection(doc: Document, area: Area, say: (msg: string, error?: boolean) => void): Promise<HTMLElement> {
  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string>) => {
    const el = Object.assign(doc.createElement(tag), props) as HTMLElementTagNameMap[K];
    el.append(...kids);
    return el;
  };
  const read = async () =>
    rowsOf(parseSites((await area.get(SITES_OFF_KEY))[SITES_OFF_KEY]), parseSites((await area.get(TEMPLATE_SITES_OFF_KEY))[TEMPLATE_SITES_OFF_KEY]));
  let rows = await read();

  const modeSelect = (mode: SiteMode, cls: string) => {
    const s = h('select', { className: cls }, ...MODES.map(([v, t]) => h('option', { value: v, textContent: t })));
    s.value = mode;
    return s;
  };
  const list = h('ul', { className: 'sitios-apagados' });
  const input = h('input', { type: 'text', className: 'sitio-nuevo', placeholder: 'Sitio o link, por ejemplo: notificaciones.scba.gov.ar' });
  input.setAttribute('aria-label', 'Sitio');
  const newMode = modeSelect('ambos', 'sitio-modo-nuevo');
  newMode.setAttribute('aria-label', 'Qué no usar en ese sitio');
  const add = h('button', { type: 'button', className: 'agregar-sitio', textContent: 'Agregar' });

  const save = async (next: SiteRow[], msg: string) => {
    rows = [...next].sort((a, b) => a.site.localeCompare(b.site));
    const { noCorrector, noTemplates } = listsOf(rows);
    await area.set({ [SITES_OFF_KEY]: noCorrector, [TEMPLATE_SITES_OFF_KEY]: noTemplates });
    draw();
    say(msg);
  };

  const draw = () => {
    list.replaceChildren(
      ...(rows.length
        ? rows.map((r) => {
            const sel = modeSelect(r.mode, 'sitio-modo');
            sel.setAttribute('aria-label', `Qué no usar en ${r.site}`);
            sel.addEventListener('change', () => {
              const mode = sel.value as SiteMode;
              void save(rows.map((x) => (x.site === r.site ? { ...x, mode } : x)), `En ${r.site} no se usa ${LABEL[mode]}.`);
            });
            const del = h('button', { type: 'button', className: 'borrar borrar-sitio', textContent: 'Borrar' });
            del.setAttribute('aria-label', `Borrar «${r.site}»`);
            del.addEventListener('click', () => void save(rows.filter((x) => x.site !== r.site), `${r.site}: vuelven a funcionar el corrector y las plantillas.`));
            return h('li', {}, h('span', { className: 'texto', textContent: r.site }), ' ', sel, ' ', del);
          })
        : [h('li', {}, h('span', { className: 'ayuda', textContent: 'Ninguno: el corrector y las plantillas funcionan en todos los sitios.' }))]),
    );
  };

  const addSite = () => {
    const site = cleanHost(input.value);
    if (!site) return say('Escribí un sitio, por ejemplo: notificaciones.scba.gov.ar', true);
    const mode = newMode.value as SiteMode;
    input.value = '';
    void save([...rows.filter((r) => r.site !== site), { site, mode }], `Listo: en ${site} no se usa ${LABEL[mode]}.`);
  };
  add.addEventListener('click', addSite);
  input.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') addSite();
  });
  draw();

  return h(
    'section',
    { id: 'sitios', className: 'sitios-sec' },
    h('h2', { textContent: 'Sitios donde no usar el corrector o las plantillas' }),
    h('p', {
      className: 'ayuda',
      textContent:
        'Para cada sitio elegís qué no usar: el corrector, las plantillas o ninguno de los dos. Sirve, por ejemplo, para editores que se rompen con textos largos. También desde la página, con clic derecho: «No corregir en este sitio» o «No mostrar plantillas en este sitio». Esta misma lista está en la configuración y en la página de plantillas.',
    }),
    h('div', { className: 'fila' }, input, newMode, add),
    list,
  );
}

// Dónde funcionan el corrector y las plantillas: solo en una lista de sitios (así viene) o en todos.
export async function activeSitesSection(doc: Document, area: Area, say: (msg: string, error?: boolean) => void): Promise<HTMLElement> {
  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string>) => {
    const el = Object.assign(doc.createElement(tag), props) as HTMLElementTagNameMap[K];
    el.append(...kids);
    return el;
  };
  let mode = parseMode((await area.get(SITES_MODE_KEY))[SITES_MODE_KEY]);
  let sites = parseActive((await area.get(SITES_ON_KEY))[SITES_ON_KEY]);

  const list = h('ul', { className: 'sitios-activos' });
  const input = h('input', { type: 'text', className: 'sitio-activo-nuevo', placeholder: 'Sitio o link, por ejemplo: mail.google.com' });
  input.setAttribute('aria-label', 'Sitio donde usar el corrector y las plantillas');
  const add = h('button', { type: 'button', className: 'agregar-sitio-activo', textContent: 'Agregar' });
  const row = h('div', { className: 'fila' }, input, add);
  const radio = (value: SitesMode, text: string) => {
    const r = h('input', { type: 'radio', name: 'sitios-modo', value, checked: mode === value });
    r.addEventListener('change', () => {
      if (!r.checked) return;
      mode = value;
      void area.set({ [SITES_MODE_KEY]: mode }).then(() => {
        draw();
        say(mode === 'todos' ? 'El corrector y las plantillas funcionan en todos los sitios.' : 'El corrector y las plantillas funcionan solo en los sitios de la lista.');
      });
    });
    return h('label', { className: 'sitio-modo-opcion' }, r, ` ${text}`);
  };

  const save = async (next: string[], msg: string) => {
    sites = [...new Set(next)].sort();
    await area.set({ [SITES_ON_KEY]: sites });
    draw();
    say(msg);
  };
  const draw = () => {
    row.hidden = list.hidden = mode === 'todos';
    list.replaceChildren(
      ...(sites.length
        ? sites.map((site) => {
            const del = h('button', { type: 'button', className: 'borrar borrar-sitio-activo', textContent: 'Borrar' });
            del.setAttribute('aria-label', `Dejar de usar en «${site}»`);
            del.addEventListener('click', () => void save(sites.filter((x) => x !== site), `${site}: ya no se usan ahí el corrector ni las plantillas.`));
            return h('li', {}, h('span', { className: 'texto', textContent: site }), ' ', del);
          })
        : [h('li', {}, h('span', { className: 'ayuda', textContent: 'Ninguno: el corrector y las plantillas no funcionan en ningún sitio.' }))]),
    );
  };
  const addSite = () => {
    const site = cleanHost(input.value);
    if (!site) return say('Escribí un sitio, por ejemplo: mail.google.com', true);
    input.value = '';
    void save([...sites, site], `Listo: el corrector y las plantillas funcionan en ${site}.`);
  };
  add.addEventListener('click', addSite);
  input.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') addSite();
  });
  draw();

  return h(
    'section',
    { id: 'sitios-activos', className: 'sitios-sec' },
    h('h2', { textContent: 'Sitios donde funcionan el corrector y las plantillas' }),
    h('p', {
      className: 'ayuda',
      textContent:
        'Para que el navegador no se ponga lento, el corrector y las plantillas arrancan solo en los sitios de esta lista. Vienen cargados WhatsApp Web, LinkedIn, Google Docs, X (Twitter), Facebook e Instagram; el resto lo agregás vos, acá o desde la página con clic derecho: «Usar el corrector y las plantillas en este sitio». Vale también para los subdominios. El bloqueador de anuncios no depende de esta lista.',
    }),
    h('div', { className: 'fila sitios-modo' }, radio('lista', 'Solo en los sitios de esta lista'), radio('todos', 'En todos los sitios (más pesado)')),
    row,
    list,
  );
}
