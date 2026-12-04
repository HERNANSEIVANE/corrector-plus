// Contactos: entender los nombres agendados «Nombre Apellido - Cargo - Empresa - UNEPP - PYMES» y
// buscar en los contactos de Google importados (CSV) por teléfono, email o nombre. Todo local.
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

// ---- CSV (Google Contacts, también Outlook) ----

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

// Últimos 10 dígitos: así +54 9 11 5555-1234, 011 15 5555-1234 y 11 5555 1234 son el mismo número.
export function phoneKey(raw: string): string {
  let d = raw.replace(/\D/g, '');
  // AMBA: «15» después del 11 (011 15 xxxx) → se saca.
  d = d.replace(/^(?:0?11)15(\d{8})$/, '11$1');
  return d.length >= 8 ? d.slice(-10) : '';
}

export function parseGoogleContacts(text: string, now = Date.now()): Book {
  const rows = parseCsv(text);
  const head = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) => names.map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1;
  const cols = (re: RegExp) => head.flatMap((h, i) => (re.test(h) ? [i] : []));
  const given = col('first name', 'given name');
  const middle = col('middle name', 'additional name');
  const family = col('last name', 'family name');
  const full = col('name', 'display name', 'file as');
  const org = col('organization name', 'organization 1 - name', 'company');
  const title = col('organization title', 'organization 1 - title', 'job title');
  const phones = cols(/^phone \d+ - value$|phone$|^mobile phone$|^business phone$|^home phone$/);
  const emails = cols(/^e-?mail \d+ - value$|^e-mail address$|^e-mail \d+ address$/);
  if (given < 0 && full < 0) throw new Error('El archivo no parece una exportación de Google Contacts (no tiene columna de nombre).');
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
  const items: BookEntry[] = [];
  for (const r of rows.slice(1)) {
    const n = [get(r, given), get(r, middle), get(r, family)].filter(Boolean).join(' ') || get(r, full);
    if (!n) continue;
    const ph = [...new Set(phones.flatMap((i) => get(r, i).split(':::')).map(phoneKey).filter(Boolean))];
    const em = [...new Set(emails.flatMap((i) => get(r, i).split(':::')).map((e) => e.trim().toLowerCase()).filter((e) => e.includes('@')))];
    items.push({ n, t: get(r, title), e: get(r, org), ph, em });
  }
  if (!items.length) throw new Error('El archivo no trae contactos.');
  return { imported: now, items };
}

export function parseBook(raw: unknown): Book | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const b = raw as Partial<Book>;
  if (!Array.isArray(b.items)) return null;
  return { imported: typeof b.imported === 'number' ? b.imported : 0, items: b.items.filter((x): x is BookEntry => !!x && typeof x.n === 'string') };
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

// Lo de la página manda; lo de la agenda completa lo que falta.
export const mergeContact = (page: Contact, book: Contact | null): Contact =>
  book ? { nombre: page.nombre || book.nombre, apellido: page.apellido || book.apellido, cargo: page.cargo || book.cargo, empresa: page.empresa || book.empresa } : page;
