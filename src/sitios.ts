// Sitios donde Corrector Plus no hace nada (ni corrector ni botón de plantillas): editores que se rompen
// o se ponen lentos con un texto largo. Vale para el sitio y sus subdominios.
export const SITES_OFF_KEY = 'sitiosApagados';
// Sitios donde no aparece el botón de plantillas. SITES_OFF_KEY: sitios donde no corrige. Las dos empiezan vacías
// (decisión de Hernán, 08/12/2026: la extensión no trae sitios cargados de entrada). Se copian en Drive como el resto.
export const TEMPLATE_SITES_OFF_KEY = 'plantillasSitiosApagados';

// Dónde funcionan el corrector y las plantillas (decisión de Hernán, 22/12/2026): de entrada solo en una lista corta
// de sitios, porque en todos se ponía pesado y rompía páginas; el resto se va agregando. 'todos' = como antes.
export const SITES_MODE_KEY = 'sitiosModo';
export const SITES_ON_KEY = 'sitiosActivos';
export type SitesMode = 'lista' | 'todos';
export const DEFAULT_SITES: readonly string[] = ['docs.google.com', 'facebook.com', 'instagram.com', 'linkedin.com', 'web.whatsapp.com', 'x.com'];
export const parseMode = (raw: unknown): SitesMode => (raw === 'todos' ? 'todos' : 'lista');
// Sin nada guardado, la lista de entrada. Una lista vacía guardada se respeta: no funciona en ningún sitio.
export const parseActive = (raw: unknown): string[] => (Array.isArray(raw) ? parseSites(raw) : [...DEFAULT_SITES]);
// Sitios de entrada sumados después (24/12/2026): a quien ya tenía su lista guardada se le agregan una sola vez, al
// actualizar. La marca queda en esta compu; si después los borra, no vuelven. Una lista vacía («en ninguno») no se toca.
export const SITES_ADDED_KEY = 'sitiosSumados';
const ADDED = ['facebook.com', 'instagram.com', 'x.com'];
export function addNewDefaults(stored: Record<string, unknown>): Record<string, unknown> | null {
  if (stored[SITES_ADDED_KEY]) return null;
  const raw = stored[SITES_ON_KEY];
  const mark = { [SITES_ADDED_KEY]: true };
  if (!Array.isArray(raw) || !raw.length) return mark;
  return { ...mark, [SITES_ON_KEY]: parseSites([...raw, ...ADDED]) };
}
export const runsHere = (host: string, mode: SitesMode, active: readonly string[]) => mode === 'todos' || isOff(host, active);

// «https://www.ejemplo.com/algo» → «ejemplo.com». Vacío si no parece un sitio.
export function cleanHost(input: string): string {
  let s = input.trim().toLowerCase();
  if (!s) return '';
  try {
    if (/^[a-z][a-z0-9+.-]*:\/\//.test(s)) s = new URL(s).hostname;
  } catch {
    return '';
  }
  s = s.replace(/^www\./, '').replace(/[/?#:].*$/, '').replace(/\.$/, '');
  return /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(s) || s === 'localhost' ? s : '';
}

export function parseSites(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map((v) => (typeof v === 'string' ? cleanHost(v) : '')).filter(Boolean))].sort();
}

export const isOff = (host: string, sites: readonly string[]) => {
  const h = host.toLowerCase().replace(/^www\./, '');
  return !!h && sites.some((s) => h === s || h.endsWith(`.${s}`));
};

// El sitio de la pestaña: en los iframes de los editores (about:blank) es el de la página que los contiene.
export function pageHost(loc: Pick<Location, 'hostname'> & { ancestorOrigins?: { length: number; [i: number]: string } }): string {
  const a = loc.ancestorOrigins;
  if (a && a.length) {
    try {
      return new URL(a[a.length - 1]!).hostname;
    } catch {
      /* sigue con el propio */
    }
  }
  return loc.hostname;
}
