// Plantillas de mensajes: modelo, variables y armado del texto final. Sin DOM.
import { emptyOverrides, isBusinessDay, type Overrides } from './feriados';

export const TEMPLATES_KEY = 'plantillas';
export const USAGE_KEY = 'plantillasUso';
export const PROFILE_KEY = 'miPerfil';
export const BUTTON_KEY = 'plantillasBoton';
export const EXPORT_APP = 'corrector-plus-plantillas';

export type Template = { id: string; name: string; folder: string; subject: string; body: string; created: number; updated: number };
export type Store = { folders: string[]; items: Template[] };
export type Usage = Record<string, { n: number; last: number }>;
// Mis datos: van en las variables «mi …».
export type Profile = { titulo: string; nombre: string; apellido: string; cargo: string; empresa: string; telefono: string; email: string; web: string };
export const PROFILE_FIELDS: Array<[keyof Profile, string, string]> = [
  ['titulo', 'Título', 'Ej.: Dr., Lic., Ing.'],
  ['nombre', 'Nombre', ''],
  ['apellido', 'Apellido', ''],
  ['cargo', 'Cargo', 'Ej.: Gerente Comercial'],
  ['empresa', 'Empresa', ''],
  ['telefono', 'Teléfono', ''],
  ['email', 'Email', ''],
  ['web', 'Sitio web', ''],
];
// En qué sitios aparece el botón de plantillas.
export type ButtonSites = { linkedin: boolean; gmail: boolean; whatsapp: boolean; otros: boolean };
export const SITE_LABELS: Array<[keyof ButtonSites, string]> = [['linkedin', 'LinkedIn'], ['gmail', 'Gmail'], ['whatsapp', 'WhatsApp'], ['otros', 'Otros sitios']];
export type Contact = { nombre: string; apellido: string; cargo: string; empresa: string };

export const emptyStore = (): Store => ({ folders: [], items: [] });
export const emptyContact = (): Contact => ({ nombre: '', apellido: '', cargo: '', empresa: '' });

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function parseTemplate(raw: unknown): Template | null {
  if (!isObj(raw)) return null;
  const id = str(raw.id, 80);
  const body = str(raw.body);
  if (!id) return null;
  return { id, name: str(raw.name, 200).trim(), folder: str(raw.folder, 100).trim(), subject: str(raw.subject, 500), body, created: num(raw.created), updated: num(raw.updated) };
}

// Lo guardado se valida siempre: si algo está fuera de forma se descarta, no rompe.
export function parseStore(raw: unknown): Store {
  if (!isObj(raw)) return emptyStore();
  const items: Template[] = [];
  const ids = new Set<string>();
  for (const t of Array.isArray(raw.items) ? raw.items : []) {
    const p = parseTemplate(t);
    if (p && !ids.has(p.id)) {
      ids.add(p.id);
      items.push(p);
    }
  }
  const folders = [...new Set([...(Array.isArray(raw.folders) ? raw.folders : []).map((f) => str(f, 100).trim()), ...items.map((t) => t.folder)].filter(Boolean))];
  return { folders, items };
}

export function parseUsage(raw: unknown): Usage {
  const out: Usage = {};
  if (!isObj(raw)) return out;
  for (const [k, v] of Object.entries(raw)) if (isObj(v)) out[k] = { n: num(v.n), last: num(v.last) };
  return out;
}

export function parseProfile(raw: unknown): Profile {
  const o = isObj(raw) ? raw : {};
  return Object.fromEntries(PROFILE_FIELDS.map(([k]) => [k, str(o[k], 200).trim()])) as Profile;
}
export function parseButtonSites(raw: unknown): ButtonSites {
  // Formato viejo: 'todos' | 'principales' | 'nunca'.
  if (raw === 'nunca') return { linkedin: false, gmail: false, whatsapp: false, otros: false };
  if (raw === 'principales') return { linkedin: true, gmail: true, whatsapp: true, otros: false };
  const o = isObj(raw) ? raw : {};
  const on = (k: string) => o[k] !== false;
  return { linkedin: on('linkedin'), gmail: on('gmail'), whatsapp: on('whatsapp'), otros: on('otros') };
}

export function upsert(store: Store, t: Template): Store {
  const items = store.items.some((x) => x.id === t.id) ? store.items.map((x) => (x.id === t.id ? t : x)) : [...store.items, t];
  return parseStore({ folders: [...store.folders, t.folder], items });
}

export const removeTemplates = (store: Store, ids: ReadonlySet<string>): Store => ({ ...store, items: store.items.filter((t) => !ids.has(t.id)) });

export function moveTemplates(store: Store, ids: ReadonlySet<string>, folder: string): Store {
  return parseStore({ folders: [...store.folders, folder], items: store.items.map((t) => (ids.has(t.id) ? { ...t, folder } : t)) });
}

export function renameFolder(store: Store, from: string, to: string): Store {
  const name = to.trim();
  return parseStore({ folders: store.folders.map((f) => (f === from ? name : f)), items: store.items.map((t) => (t.folder === from ? { ...t, folder: name } : t)) });
}

// Borrar una carpeta no borra sus plantillas: quedan sin carpeta.
export function removeFolder(store: Store, folder: string): Store {
  return { folders: store.folders.filter((f) => f !== folder), items: store.items.map((t) => (t.folder === folder ? { ...t, folder: '' } : t)) };
}

export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function search(items: readonly Template[], query: string, folder?: string): Template[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return items.filter((t) => (folder === undefined || t.folder === folder) && words.every((w) => fold(`${t.name} ${t.subject} ${t.body} ${t.folder}`).includes(w)));
}

export type Sort = 'uso' | 'recientes' | 'nombre';
export function sortTemplates(items: readonly Template[], usage: Usage, by: Sort): Template[] {
  const byName = (a: Template, b: Template) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  return [...items].sort((a, b) => {
    if (by === 'uso') return (usage[b.id]?.n ?? 0) - (usage[a.id]?.n ?? 0) || (usage[b.id]?.last ?? 0) - (usage[a.id]?.last ?? 0) || byName(a, b);
    if (by === 'recientes') return Math.max(b.updated, usage[b.id]?.last ?? 0) - Math.max(a.updated, usage[a.id]?.last ?? 0) || byName(a, b);
    return byName(a, b);
  });
}

export const countUse = (u: Usage, id: string, now: number): Usage => ({ ...u, [id]: { n: (u[id]?.n ?? 0) + 1, last: now } });

// ---- Nombres de contacto ----

const TITLES = /^(?:dr|dra|lic|ing|cr|cra|cdor|cdora|arq|prof|sr|sra|srta|mr|mrs|ms|esc|abog)\.?$/i;
const smallWords = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'da', 'do', 'dos', 'das', 'van', 'von', 'di']);

function capitalize(word: string, first: boolean): string {
  if (!first && smallWords.has(word.toLowerCase())) return word.toLowerCase();
  return word
    .split(/([-'’])/)
    .map((p) => (p.length > 0 && !/[-'’]/.test(p) ? p[0]!.toLocaleUpperCase('es') + p.slice(1).toLocaleLowerCase('es') : p))
    .join('');
}

// «JUAN PÉREZ, MBA 🚀 (él)» → «Juan Pérez». Saca emojis, paréntesis, títulos y lo que va después de una coma o barra.
export function cleanName(raw: string): string {
  let s = raw.normalize('NFC').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  s = s.split(/\s[|•·–—]\s|,|\s\/\s/)[0] ?? '';
  s = s.replace(/[^\p{L}\p{M}\s.'’-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const cleaned = s
    .split(' ')
    .filter((w) => w && !TITLES.test(w) && !/^\.+$/.test(w))
    .map((w) => w.replace(/\.$/, ''));
  // Solo se cambian mayúsculas si viene todo en mayúsculas o todo en minúsculas.
  const joined = cleaned.join(' ');
  const shouting = joined === joined.toLocaleUpperCase('es') || joined === joined.toLocaleLowerCase('es');
  return shouting ? cleaned.map((w, i) => capitalize(w, i === 0)).join(' ') : joined;
}

// Un teléfono o un email no es un nombre.
export const looksLikeName = (s: string) => /\p{L}/u.test(s) && !/@/.test(s) && !/^\+?[\d\s()-]{6,}$/.test(s);

export function splitName(full: string): { nombre: string; apellido: string } {
  const clean = looksLikeName(full) ? cleanName(full) : '';
  const [nombre = '', ...rest] = clean.split(' ').filter(Boolean);
  return { nombre, apellido: rest.join(' ') };
}

// ---- Variables ----

export type VarInfo = { token: string; label: string; help: string };
export const VARIABLES: VarInfo[] = [
  { token: 'nombre', label: 'Nombre', help: 'Nombre del contacto' },
  { token: 'apellido', label: 'Apellido', help: 'Apellido del contacto' },
  { token: 'nombre completo', label: 'Nombre completo', help: 'Nombre y apellido del contacto' },
  { token: 'cargo', label: 'Cargo', help: 'Cargo del contacto (LinkedIn)' },
  { token: 'empresa', label: 'Empresa', help: 'Empresa del contacto (LinkedIn)' },
  { token: 'mi nombre', label: 'Mi nombre', help: 'Tu nombre (de «Mis datos»)' },
  { token: 'mi apellido', label: 'Mi apellido', help: 'Tu apellido' },
  { token: 'mi nombre completo', label: 'Mi nombre completo', help: 'Tu nombre y apellido' },
  { token: 'mi título', label: 'Mi título', help: 'Tu título (Dr., Lic., Ing.…)' },
  { token: 'mi cargo', label: 'Mi cargo', help: 'Tu cargo' },
  { token: 'mi empresa', label: 'Mi empresa', help: 'Tu empresa' },
  { token: 'mi teléfono', label: 'Mi teléfono', help: 'Tu teléfono' },
  { token: 'mi email', label: 'Mi email', help: 'Tu email' },
  { token: 'mi web', label: 'Mi web', help: 'Tu sitio web' },
  { token: 'mi firma', label: 'Mi firma', help: 'Firma armada con tus datos: título y nombre, cargo y empresa, teléfono, email y web (cada uno en su renglón; lo que no cargaste no aparece)' },
  { token: 'saludo', label: 'Saludo', help: '«Buen día», «Buenas tardes» o «Buenas noches» según la hora' },
];

const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function addDays(from: Date, n: number, workdays: boolean, holidays: Overrides = emptyOverrides()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  if (!workdays) {
    d.setDate(d.getDate() + n);
    return d;
  }
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (isBusinessDay(d, holidays)) left--;
  }
  return d;
}

export const formatDate = (d: Date) => `${DAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;


export function greeting(d: Date): string {
  const h = d.getHours();
  return h >= 5 && h < 13 ? 'Buen día' : h >= 13 && h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

export type RenderCtx = { contact: Contact; me: Profile; now: Date; holidays?: Overrides };

const TOKEN = /\{\{\s*([^{}]*?)\s*\}\}/g;

// Valor de una variable, o null si no es una variable conocida (se deja como está).
function valueOf(inner: string, ctx: RenderCtx): string | null {
  const [head = '', ...alts] = inner.split('|');
  const key = fold(head.trim());
  const backup = alts.join('|').trim();
  const c = ctx.contact;
  const pick = (v: string) => v.trim() || backup;
  // Con o sin tilde: «+2 hábiles», «+2 habiles», «+2 días hábiles», «+3 días», «+3 corridos».
  const date = /^fecha(?:\s*\+?\s*(\d{1,3})\s*(?:dias?\s*)?(habil(?:es)?|corridos?)?)?$/.exec(key);
  if (date) {
    if (!date[1]) return formatDate(ctx.now);
    return formatDate(addDays(ctx.now, Number(date[1]), (date[2] ?? 'corridos').startsWith('habil'), ctx.holidays));
  }
  if (key === 'si habil') return isBusinessDay(ctx.now, ctx.holidays) ? (alts[0] ?? '') : (alts[1] ?? '');
  switch (key) {
    case 'nombre':
      return pick(c.nombre);
    case 'apellido':
      return pick(c.apellido);
    case 'nombre completo':
      return pick(`${c.nombre} ${c.apellido}`);
    case 'cargo':
      return pick(c.cargo);
    case 'empresa':
      return pick(c.empresa);
    case 'mi nombre':
      return pick(ctx.me.nombre);
    case 'mi apellido':
      return pick(ctx.me.apellido);
    case 'mi nombre completo':
      return pick(`${ctx.me.nombre} ${ctx.me.apellido}`);
    case 'mi titulo':
      return pick(ctx.me.titulo);
    case 'mi cargo':
      return pick(ctx.me.cargo);
    case 'mi empresa':
      return pick(ctx.me.empresa);
    case 'mi telefono':
    case 'mi tel':
    case 'mi celular':
      return pick(ctx.me.telefono);
    case 'mi email':
    case 'mi mail':
      return pick(ctx.me.email);
    case 'mi web':
    case 'mi sitio web':
      return pick(ctx.me.web);
    case 'mi firma':
      return pick(signature(ctx.me));
    case 'saludo':
      return greeting(ctx.now);
    default:
      return null;
  }
}

// «Dr. Juan Pérez / Gerente Comercial · ACME / 11 5555-5555 · juan@acme.com / acme.com», sin renglones vacíos.
export function signature(me: Profile): string {
  const line = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(' · ');
  const name = [me.titulo, me.nombre, me.apellido].map((p) => p.trim()).filter(Boolean).join(' ');
  return [name, line(me.cargo, me.empresa), line(me.telefono, me.email), me.web.trim()].filter(Boolean).join('\n');
}

// Arma el texto final. Si una variable queda vacía, se lleva el espacio de antes cuando sigue un signo
// («¿Cómo estás {{nombre}}?» → «¿Cómo estás?»).
export function render(body: string, ctx: RenderCtx): string {
  let out = '';
  let last = 0;
  for (const m of body.matchAll(TOKEN)) {
    const at = m.index;
    const value = valueOf(m[1]!, ctx);
    if (value === null) continue;
    let before = body.slice(last, at);
    const next = body[at + m[0].length] ?? '';
    if (!value && before.endsWith(' ') && (next === '' || /[\s,.;:!?)»”]/.test(next))) before = before.slice(0, -1);
    out += before + value;
    last = at + m[0].length;
  }
  return out + body.slice(last);
}

// Variables de contacto que usa la plantilla: para saber si hace falta pedir el nombre.
export function usesContact(body: string): boolean {
  for (const m of body.matchAll(TOKEN)) if (/^(nombre|apellido|nombre completo|cargo|empresa)$/.test(fold((m[1] ?? '').split('|')[0]!.trim()))) return true;
  return false;
}

// ---- Exportar / importar ----

export const exportTemplates = (store: Store) => ({ app: EXPORT_APP, version: 1, folders: store.folders, items: store.items });

export function parseTemplatesImport(raw: unknown): Store {
  if (!isObj(raw) || raw.app !== EXPORT_APP || !Array.isArray(raw.items)) throw new Error('El archivo no es una exportación de plantillas de Corrector Plus.');
  const store = parseStore(raw);
  if (!store.items.length && !store.folders.length) throw new Error('El archivo no trae plantillas.');
  return store;
}

// Lo importado se suma; si una plantilla ya existe (mismo id), gana la importada.
export function mergeTemplates(cur: Store, inc: Store): Store {
  const byId = new Map(cur.items.map((t) => [t.id, t]));
  for (const t of inc.items) byId.set(t.id, t);
  return parseStore({ folders: [...cur.folders, ...inc.folders], items: [...byId.values()] });
}
