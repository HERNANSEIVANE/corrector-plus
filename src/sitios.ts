// Sitios donde Corrector Plus no hace nada (ni corrector ni botón de plantillas): editores que se rompen
// o se ponen lentos con un texto largo, como el de notificaciones de la SCBA. Vale para el sitio y sus subdominios.
export const SITES_OFF_KEY = 'sitiosApagados';
// De entrada: el editor de presentaciones de la SCBA se rompe con escritos largos (avisado por Hernán, 08/12/2026).
export const DEFAULT_SITES_OFF = ['notificaciones.scba.gov.ar'];
// Sitios donde no aparece el botón de plantillas. SITES_OFF_KEY: sitios donde no corrige. De entrada, la SCBA en las dos.
export const TEMPLATE_SITES_OFF_KEY = 'plantillasSitiosApagados';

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

export function parseSites(raw: unknown, defaults: readonly string[] = DEFAULT_SITES_OFF): string[] {
  if (raw === undefined) return [...defaults];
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
