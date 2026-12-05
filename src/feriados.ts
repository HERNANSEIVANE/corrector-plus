// Feriados nacionales de Argentina, para contar días hábiles. 2026 y 2027 según el calendario oficial
// (incluye puentes y feriados puestos por decreto); otros años, por las reglas de la ley 27.399.
// Cada uno puede marcar o desmarcar días a mano (FERIADOS_KEY) y sumar feriados de otros países
// (se bajan una vez desde date.nager.at y quedan guardados en «otros»).

export const FERIADOS_KEY = 'feriadosPropios';
// paises: los que cuentan (AR viene adentro); otros: { CL: { '2026-09-18': 'Fiestas Patrias' } }.
export type Overrides = { add: string[]; remove: string[]; paises: string[]; otros: Record<string, Record<string, string>> };

const OFFICIAL: Record<number, Array<[string, string]>> = {
  2026: [
    ['01-01', 'Año nuevo'], ['02-16', 'Carnaval'], ['02-17', 'Carnaval'], ['03-23', 'Puente turístico'], ['03-24', 'Día de la Memoria'],
    ['04-02', 'Día de Malvinas'], ['04-03', 'Viernes Santo'], ['05-01', 'Día del Trabajador'], ['05-25', 'Revolución de Mayo'],
    ['06-15', 'Paso a la Inmortalidad de Güemes'], ['06-20', 'Día de la Bandera'], ['07-09', 'Día de la Independencia'], ['07-10', 'Puente turístico'],
    ['08-17', 'Paso a la Inmortalidad de San Martín'], ['10-12', 'Día de la Diversidad Cultural'], ['11-09', 'Visita del papa León XIV'],
    ['11-23', 'Día de la Soberanía Nacional'], ['12-07', 'Puente turístico'], ['12-08', 'Inmaculada Concepción'], ['12-25', 'Navidad'],
  ],
  2027: [
    ['01-01', 'Año nuevo'], ['02-08', 'Carnaval'], ['02-09', 'Carnaval'], ['03-24', 'Día de la Memoria'], ['03-26', 'Viernes Santo'],
    ['04-02', 'Día de Malvinas'], ['05-01', 'Día del Trabajador'], ['05-25', 'Revolución de Mayo'], ['06-17', 'Paso a la Inmortalidad de Güemes'],
    ['06-20', 'Día de la Bandera'], ['07-09', 'Día de la Independencia'], ['08-17', 'Paso a la Inmortalidad de San Martín'],
    ['10-12', 'Día de la Diversidad Cultural'], ['11-20', 'Día de la Soberanía Nacional'], ['12-08', 'Inmaculada Concepción'], ['12-25', 'Navidad'],
  ],
};

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d);

// Domingo de Pascua (algoritmo de Gauss/Meeus).
export function easter(y: number): Date {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return at(y, month, day);
}

const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Trasladables: martes o miércoles pasan al lunes anterior; jueves o viernes, al lunes siguiente.
function moved(d: Date): Date {
  const w = d.getDay();
  if (w === 2 || w === 3) return plus(d, 1 - w);
  if (w === 4 || w === 5) return plus(d, 8 - w);
  return d;
}

function byRules(y: number): Array<[string, string]> {
  const e = easter(y);
  const list: Array<[Date, string]> = [
    [at(y, 1, 1), 'Año nuevo'], [plus(e, -48), 'Carnaval'], [plus(e, -47), 'Carnaval'], [at(y, 3, 24), 'Día de la Memoria'],
    [at(y, 4, 2), 'Día de Malvinas'], [plus(e, -2), 'Viernes Santo'], [at(y, 5, 1), 'Día del Trabajador'], [at(y, 5, 25), 'Revolución de Mayo'],
    [moved(at(y, 6, 17)), 'Paso a la Inmortalidad de Güemes'], [at(y, 6, 20), 'Día de la Bandera'], [at(y, 7, 9), 'Día de la Independencia'],
    [moved(at(y, 8, 17)), 'Paso a la Inmortalidad de San Martín'], [moved(at(y, 10, 12)), 'Día de la Diversidad Cultural'],
    [moved(at(y, 11, 20)), 'Día de la Soberanía Nacional'], [at(y, 12, 8), 'Inmaculada Concepción'], [at(y, 12, 25), 'Navidad'],
  ];
  return list.map(([d, n]) => [isoDate(d).slice(5), n]);
}

const cache = new Map<number, Map<string, string>>();
export function nationalHolidays(y: number): Map<string, string> {
  let m = cache.get(y);
  if (!m) {
    m = new Map((OFFICIAL[y] ?? byRules(y)).map(([md, n]) => [`${y}-${md}`, n]));
    cache.set(y, m);
  }
  return m;
}

export const emptyOverrides = (): Overrides => ({ add: [], remove: [], paises: ['AR'], otros: {} });
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const CODE = /^[A-Z]{2}$/;
export function parseOverrides(raw: unknown): Overrides {
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const list = (v: unknown) => [...new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && ISO.test(x)) : [])];
  const paises = Array.isArray(o.paises) ? [...new Set(o.paises.filter((x): x is string => typeof x === 'string' && CODE.test(x)))] : ['AR'];
  const otros: Overrides['otros'] = {};
  if (o.otros && typeof o.otros === 'object') {
    for (const [c, days] of Object.entries(o.otros as Record<string, unknown>)) {
      if (!CODE.test(c) || !days || typeof days !== 'object') continue;
      otros[c] = Object.fromEntries(Object.entries(days as Record<string, unknown>).filter(([k, v]) => ISO.test(k) && typeof v === 'string')) as Record<string, string>;
    }
  }
  return { add: list(o.add), remove: list(o.remove), paises, otros };
}

// Nombre en español de un país por su código («CL» → «Chile»).
export function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(['es'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

// Feriados de ese día en los países elegidos, sin lo marcado a mano.
function baseHoliday(iso: string, y: number, o: Overrides): string | null {
  const names: string[] = [];
  const many = o.paises.length > 1;
  for (const c of o.paises) {
    const n = c === 'AR' ? nationalHolidays(y).get(iso) : o.otros[c]?.[iso];
    if (n) names.push(many ? `${n} (${countryName(c)})` : n);
  }
  return names.length ? names.join(' · ') : null;
}

// Nombre del feriado ese día, o null si no es feriado.
export function holidayName(d: Date, o: Overrides = emptyOverrides()): string | null {
  const iso = isoDate(d);
  if (o.remove.includes(iso)) return null;
  if (o.add.includes(iso)) return 'Marcado por vos';
  return baseHoliday(iso, d.getFullYear(), o);
}

// Suma o saca un país. Al sumarlo se guardan sus feriados (days: { fecha: nombre }).
export function addCountry(o: Overrides, code: string, days: Record<string, string> = {}): Overrides {
  const paises = o.paises.includes(code) ? o.paises : [...o.paises, code];
  return code === 'AR' ? { ...o, paises } : { ...o, paises, otros: { ...o.otros, [code]: { ...o.otros[code], ...days } } };
}
export function removeCountry(o: Overrides, code: string): Overrides {
  const otros = { ...o.otros };
  delete otros[code];
  return { ...o, paises: o.paises.filter((c) => c !== code), otros };
}

export const isBusinessDay = (d: Date, o?: Overrides) => d.getDay() !== 0 && d.getDay() !== 6 && holidayName(d, o) === null;

// Marca o desmarca un día como feriado.
export function toggleHoliday(o: Overrides, d: Date): Overrides {
  const iso = isoDate(d);
  const national = baseHoliday(iso, d.getFullYear(), o) !== null;
  const on = holidayName(d, o) !== null;
  const add = o.add.filter((x) => x !== iso);
  const remove = o.remove.filter((x) => x !== iso);
  if (on) return national ? { ...o, add, remove: [...remove, iso] } : { ...o, add, remove };
  return national ? { ...o, add, remove } : { ...o, add: [...add, iso], remove };
}
