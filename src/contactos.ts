// Contactos: entender los nombres agendados «Nombre Apellido - Cargo - Empresa - UNEPP - PYMES» y
// buscar en los contactos de Google (de una o varias cuentas) por teléfono, email o nombre.
import { emptyContact, fold, splitName, type Contact } from './plantillas';

export const BOOK_KEY = 'contactosGoogle';
export type BookEntry = { n: string; t: string; e: string; ph: string[]; em: string[] };
export type Book = { imported: number; items: BookEntry[] };

// Etiquetas del final que no son datos de la persona.
const TAG = /^(unepp|pymes?|pep|meab|cliente(\s+\p{L}+)?|sin\s*abono|ex\s*cliente|proveedor|contacto|prospecto)$/iu;
const DATE = /^\d{1,2}\/\d{1,2}\/\d{2,4}$/;
const ROLE = /\b(due[ñn]o|due[ñn]a|socio|socia|presidente|presidenta|director|directora|gerente|ceo|cfo|coo|cto|cmo|fundador|fundadora|founder|co-?founder|titular|propietario|propietaria|owner|managing|jefe|jefa|encargad[oa]|responsable|administrador|administradora|contador|contadora|abogad[oa]|escriban[oa]|m[ée]dic[oa]|ingenier[oa]|vicepresidente|vp|head|manager|l[ií]der|coordinador|coordinadora|asesor|asesora|consultor|consultora|apoderad[oa]|s[ií]ndico|accionista|comercial|ventas|compras|rrhh)\b/iu;
const looksLikeRole = (s: string) => ROLE.test(s);

// «Gaston Ferretti - Socio - Ferretti ABC - UNEPP - PYMES» → nombre, apellido, cargo y empresa.
// También el formato de clientes «dd/mm/aaaa - EMPRESA - Nombre - Cargo - CLIENTE Argentina».
export function parseAgendaName(raw: string): Contact {
  const parts = raw
    .split(/\s+[-–—|]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return { ...emptyContact(), ...splitName(raw) };
  const isClient = DATE.test(parts[0]!) || /^sin\s*abono$/i.test(parts[0]!);
  const rest = parts.filter((p, i) => !(i === 0 && isClient) && !TAG.test(p) && !DATE.test(p));
  if (isClient && rest.length >= 2) {
    // EMPRESA - Nombre [- Cargo]
    const [empresa, name, cargo = ''] = rest;
    return { ...splitName(name!), cargo, empresa: empresa! };
  }
  const [name = '', a = '', b = ''] = rest;
  const person = splitName(name);
  if (rest.length >= 3) return { ...person, cargo: a, empresa: b };
  if (rest.length === 2) return looksLikeRole(a) ? { ...person, cargo: a, empresa: '' } : { ...person, cargo: '', empresa: a };
  return { ...emptyContact(), ...person };
}

// Últimos 10 dígitos: así +54 9 11 5555-1234, 011 15 5555-1234 y 11 5555 1234 son el mismo número.
export function phoneKey(raw: string): string {
  let d = raw.replace(/\D/g, '');
  // AMBA: «15» después del 11 (011 15 xxxx) → se saca.
  d = d.replace(/^(?:0?11)15(\d{8})$/, '11$1');
  return d.length >= 8 ? d.slice(-10) : '';
}

// Guardado: { cuentas: { email: { imported, items } } }. Para buscar se juntan todas las cuentas.
export type Accounts = Record<string, { imported: number; items: BookEntry[]; error?: string }>;
export function parseAccounts(raw: unknown): Accounts {
  const c = (raw as { cuentas?: unknown } | null)?.cuentas;
  if (typeof c !== 'object' || c === null) return {};
  const out: Accounts = {};
  for (const [email, v] of Object.entries(c as Record<string, unknown>)) {
    const a = v as Partial<Accounts[string]>;
    if (a && Array.isArray(a.items)) out[email] = { imported: typeof a.imported === 'number' ? a.imported : 0, items: a.items.filter((x): x is BookEntry => !!x && typeof x.n === 'string'), error: typeof a.error === 'string' ? a.error : undefined };
  }
  return out;
}

export function parseBook(raw: unknown): Book | null {
  const accounts = Object.values(parseAccounts(raw));
  if (!accounts.length) return null;
  return { imported: Math.max(...accounts.map((a) => a.imported)), items: accounts.flatMap((a) => a.items) };
}

export type Keys = { name?: string; phone?: string; email?: string };

// Busca por email, después por teléfono y por último por nombre exacto.
export function lookup(book: Book | null, keys: Keys): Contact | null {
  if (!book) return null;
  const email = keys.email?.trim().toLowerCase();
  const phone = keys.phone ? phoneKey(keys.phone) : '';
  let hit = (email && book.items.find((x) => x.em.includes(email))) || (phone && book.items.find((x) => x.ph.includes(phone))) || undefined;
  if (!hit && keys.name) {
    const want = fold(keys.name.trim());
    const first = fold(keys.name.split(/\s+[-–—|]\s+/)[0]!.trim());
    hit = book.items.find((x) => fold(x.n) === want) ?? (first.includes(' ') ? book.items.find((x) => fold(x.n.split(/\s+[-–—|]\s+/)[0]!.trim()) === first) : undefined);
  }
  if (!hit) return null;
  const c = parseAgendaName(hit.n);
  return { ...c, cargo: c.cargo || hit.t, empresa: c.empresa || hit.e };
}

// Contactos corregidos a mano en el panel y guardados: { clave: Contact }.
export const SAVED_KEY = 'contactosGuardados';
export type Saved = Record<string, Contact>;

// Clave de la persona: email, si no teléfono, si no nombre (sin acentos ni mayúsculas).
export function contactKey(keys: Keys): string | null {
  const email = keys.email?.trim().toLowerCase();
  if (email && email.includes('@')) return `email:${email}`;
  const phone = keys.phone ? phoneKey(keys.phone) : '';
  if (phone) return `tel:${phone}`;
  const name = keys.name ? fold(keys.name.trim()).replace(/\s+/g, ' ') : '';
  return name ? `nombre:${name}` : null;
}

export function parseSaved(raw: unknown): Saved {
  const out: Saved = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const c = v as Partial<Contact>;
    const s = (x: unknown) => (typeof x === 'string' ? x : '');
    out[k] = { nombre: s(c.nombre), apellido: s(c.apellido), cargo: s(c.cargo), empresa: s(c.empresa) };
  }
  return out;
}

// Lo de la página manda; lo de la agenda completa lo que falta.
export const mergeContact = (page: Contact, book: Contact | null): Contact =>
  book ? { nombre: page.nombre || book.nombre, apellido: page.apellido || book.apellido, cargo: page.cargo || book.cargo, empresa: page.empresa || book.empresa } : page;
