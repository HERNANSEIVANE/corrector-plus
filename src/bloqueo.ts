// Bloqueador de anuncios: qué se guarda y cómo se arma lo que se le pide a Chrome.
// Las listas de filtros vienen con la extensión (carpeta filtros/, se arman con «pnpm filtros»).
import { compile, emptyCosmetic, type Cosmetic, type Rule } from './filtros';
import { cleanHost, parseSites } from './sitios';

export const BLOCK_KEY = 'bloqueador';
export const BLOCK_ALLOW_KEY = 'bloqueoPermitidos';
export const BLOCK_FILTERS_KEY = 'bloqueoFiltros';

export const LISTS = [
  { id: 'anuncios', title: 'Bloquear anuncios', help: 'Saca la publicidad de las páginas: banners, videos de publicidad y ventanas de anuncios.' },
  { id: 'seguimiento', title: 'Bloquear el seguimiento adicional', help: 'Frena a las empresas conocidas que registran lo que hacés en los sitios que visitás.' },
  { id: 'redes', title: 'Bloquear el seguimiento de los íconos de redes sociales', help: 'Saca los botones de compartir y «me gusta» con los que las redes sociales arman un perfil tuyo.' },
  { id: 'cookies', title: 'Bloquear los avisos de cookies', help: 'Oculta los carteles que piden aceptar cookies.' },
  { id: 'notificaciones', title: 'Bloquear los pedidos de notificaciones', help: 'Los sitios dejan de preguntarte si querés recibir notificaciones.' },
  { id: 'distracciones', title: 'Bloquear otras distracciones', help: 'Carteles de boletines, videos flotantes, encuestas y pedidos de suscripción.' },
] as const;
export type ListId = (typeof LISTS)[number]['id'];
export const LIST_IDS: readonly ListId[] = LISTS.map((l) => l.id);

export type BlockSettings = { activo: boolean; listas: Record<ListId, boolean>; contador: boolean; menu: boolean };
export const BLOCK_DEFAULTS: BlockSettings = {
  activo: true,
  listas: { anuncios: true, seguimiento: false, redes: false, cookies: false, notificaciones: false, distracciones: false },
  contador: true,
  menu: true,
};

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

export function cleanSettings(raw: unknown): BlockSettings {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<BlockSettings>;
  const l = (typeof r.listas === 'object' && r.listas !== null ? r.listas : {}) as Partial<Record<ListId, unknown>>;
  const listas = {} as Record<ListId, boolean>;
  for (const id of LIST_IDS) listas[id] = bool(l[id], BLOCK_DEFAULTS.listas[id]);
  return { activo: bool(r.activo, BLOCK_DEFAULTS.activo), listas, contador: bool(r.contador, BLOCK_DEFAULTS.contador), menu: bool(r.menu, BLOCK_DEFAULTS.menu) };
}

export function cleanFilters(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map((v) => (typeof v === 'string' ? v.trim() : '')).filter((v) => v && v.length <= 2000))];
}

export const enabledLists = (s: BlockSettings): ListId[] => (s.activo ? LIST_IDS.filter((id) => s.listas[id]) : []);

// Las reglas propias van de este número en adelante; la de sitios permitidos tiene el suyo.
export const ALLOW_RULE_ID = 5000;
export const CUSTOM_FIRST_ID = 10000;
export const isBlockerRule = (id: number) => id >= ALLOW_RULE_ID;

// «Mis filtros» y los sitios permitidos, como reglas de red y selectores.
export function ownRules(s: BlockSettings, sites: readonly string[], filters: readonly string[]): { rules: Rule[]; cosmetic: Cosmetic; bad: string[] } {
  if (!s.activo) return { rules: [], cosmetic: emptyCosmetic(), bad: [] };
  const bad: string[] = [];
  const ok: string[] = [];
  for (const f of filters) {
    const c = compile([f]);
    if (c.filters) ok.push(f);
    else if (c.skipped) bad.push(f);
  }
  const c = compile(ok, CUSTOM_FIRST_ID);
  // Lo propio le gana a las listas.
  const rules: Rule[] = c.rules.map((r) => ({ ...r, priority: 2 }));
  if (sites.length) {
    rules.push({ id: ALLOW_RULE_ID, priority: 100, action: { type: 'allowAllRequests' }, condition: { requestDomains: [...sites], resourceTypes: ['main_frame'] } });
  }
  return { rules, cosmetic: c.cosmetic, bad };
}

// El filtro para ocultar un elemento en un sitio: «sitio.com##selector».
export function hideFilter(host: string, selector: string): string {
  const site = cleanHost(host);
  const sel = selector.trim();
  return site && sel && !/[{}]/.test(sel) ? `${site}##${sel}` : '';
}

// ¿Sirve como filtro? Para avisar en la configuración.
export const validFilter = (f: string) => compile([f]).filters > 0;

export const parseAllowed = parseSites;
