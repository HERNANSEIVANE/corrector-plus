// Copia de seguridad en Google Drive: qué se guarda y cómo se combinan dos compus.
import { BLOCK_ALLOW_KEY, BLOCK_FILTERS_KEY, BLOCK_KEY } from './bloqueo';
// Las dos compus se fusionan: se suma lo que se agregó en cada una y se saca lo que se borró en cualquiera.
// Para saber qué se agregó o borró, cada compu guarda la última versión sincronizada (la «base»).
// Solo si el mismo dato suelto (por ejemplo, el idioma) se cambió distinto en las dos, gana el último cambio.
// La primera vez en una compu con datos propios, se suman.
import { parseLearned } from './learned';
import { mergeTemplates, parseStore, parseUsage } from './plantillas';
import { SITES_MODE_KEY, SITES_OFF_KEY, SITES_ON_KEY, TEMPLATE_SITES_OFF_KEY } from './sitios';
import { FIX_MODEL_KEY } from './corregir';
import { AI_ENGINE_KEY, QWEN_MODEL_KEY } from './ollama';
import { cleanWords, LANG_KEY, LEARNED_KEY, LEVEL_KEY, mergeImport, RULES_OFF_KEY, WORDS_KEY } from './prefs';
import { FERIADOS_KEY, parseOverrides } from './feriados';

export const ACCOUNT_KEY = 'cuentaGoogle';
export const CONTACT_ACCOUNTS_KEY = 'cuentasContactos';
export const SYNC_META_KEY = 'respaldoFechas';
export const SYNC_STATE_KEY = 'respaldoEstado';
// Última versión sincronizada de cada dato: la base de la fusión.
export const SYNC_BASE_KEY = 'respaldoBase';

export const BACKUP_KEYS = [
  WORDS_KEY, LEARNED_KEY, RULES_OFF_KEY, LANG_KEY, LEVEL_KEY,
  'plantillas', 'plantillasUso', 'miPerfil', 'plantillasBoton', FERIADOS_KEY, CONTACT_ACCOUNTS_KEY, 'contactosGuardados', SITES_OFF_KEY, TEMPLATE_SITES_OFF_KEY, SITES_MODE_KEY, SITES_ON_KEY,
  AI_ENGINE_KEY, QWEN_MODEL_KEY, FIX_MODEL_KEY, BLOCK_KEY, BLOCK_ALLOW_KEY, BLOCK_FILTERS_KEY,
] as const;

export type Entry = { value: unknown; modified: number };
export type Snapshot = { app: 'corrector-plus'; version: 1; savedAt: number; keys: Record<string, Entry> };
export type SyncState = { last: number; error: string };

export function parseSnapshot(raw: unknown): Snapshot | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const s = raw as Partial<Snapshot>;
  if (s.app !== 'corrector-plus' || typeof s.keys !== 'object' || s.keys === null) return null;
  const keys: Record<string, Entry> = {};
  for (const [k, v] of Object.entries(s.keys)) if (v && typeof v === 'object' && typeof (v as Entry).modified === 'number') keys[k] = v as Entry;
  return { app: 'corrector-plus', version: 1, savedAt: typeof s.savedAt === 'number' ? s.savedAt : 0, keys };
}

// Cómo se suman dos versiones del mismo dato la primera vez.
function merge(key: string, local: unknown, remote: unknown): unknown {
  switch (key) {
    case WORDS_KEY:
    case RULES_OFF_KEY:
    case SITES_OFF_KEY:
    case TEMPLATE_SITES_OFF_KEY:
    case BLOCK_ALLOW_KEY:
    case BLOCK_FILTERS_KEY:
      return [...new Set([...cleanWords(remote), ...cleanWords(local)])];
    case LEARNED_KEY:
      return mergeImport({ userWords: [], learned: parseLearned(remote) }, { userWords: [], learned: parseLearned(local) }).learned;
    case 'plantillas':
      return mergeTemplates(parseStore(remote), parseStore(local));
    case 'plantillasUso': {
      const a = parseUsage(remote);
      const b = parseUsage(local);
      const out = { ...a };
      for (const [id, u] of Object.entries(b)) out[id] = { n: Math.max(u.n, a[id]?.n ?? 0), last: Math.max(u.last, a[id]?.last ?? 0) };
      return out;
    }
    case FERIADOS_KEY: {
      const a = parseOverrides(remote);
      const b = parseOverrides(local);
      return {
        add: [...new Set([...a.add, ...b.add])],
        remove: [...new Set([...a.remove, ...b.remove])],
        paises: [...new Set([...a.paises, ...b.paises])],
        otros: { ...a.otros, ...b.otros },
      };
    }
    case 'contactosGuardados':
      return { ...(remote && typeof remote === 'object' ? remote : {}), ...(local && typeof local === 'object' ? local : {}) };
    case 'cuentasContactos':
      return [...new Set([...cleanWords(remote), ...cleanWords(local)])];
    default:
      return local;
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const withIds = (v: unknown): v is Array<Record<string, unknown> & { id: string }> => Array.isArray(v) && v.every((x) => isObj(x) && typeof x.id === 'string');

// Fusión de tres vías: b = última versión sincronizada, l = esta compu, r = Drive.
// newer: qué lado gana si las dos cambiaron el mismo dato suelto.
export function merge3(b: unknown, l: unknown, r: unknown, newer: 'l' | 'r'): unknown {
  if (same(l, r)) return l;
  if (same(l, b)) return r;
  if (same(r, b)) return l;
  // Cambiaron las dos.
  if (typeof l === 'number' && typeof r === 'number') return Math.max(l, r);
  if (strings(l) && strings(r)) {
    const base = strings(b) ? b : [];
    const gone = new Set([...base.filter((x) => !l.includes(x)), ...base.filter((x) => !r.includes(x))]);
    return [...new Set([...l, ...r])].filter((x) => !gone.has(x));
  }
  if (withIds(l) && withIds(r)) {
    const byId = (list: unknown) => new Map((withIds(list) ? list : []).map((x) => [x.id, x]));
    const B = byId(b);
    const L = byId(l);
    const R = byId(r);
    const out: unknown[] = [];
    for (const id of new Set([...L.keys(), ...R.keys()])) {
      // En plantillas, si las dos editaron la misma, gana la de «updated» más nuevo.
      const li = L.get(id);
      const ri = R.get(id);
      const side = li && ri && typeof li.updated === 'number' && typeof ri.updated === 'number' ? (li.updated >= ri.updated ? 'l' : 'r') : newer;
      const v = merge3(B.get(id), li, ri, side);
      if (v !== undefined) out.push(v);
    }
    return out;
  }
  if (isObj(l) && isObj(r)) {
    const base = isObj(b) ? b : {};
    const out: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const v = merge3(base[k], l[k], r[k], newer);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return newer === 'l' ? l : r;
}

// Datos que se suman en vez de ganar por fecha cuando no hay base guardada (compus que venían de una versión anterior).
const SUMMABLE = new Set<string>([BLOCK_ALLOW_KEY, BLOCK_FILTERS_KEY, WORDS_KEY, RULES_OFF_KEY, SITES_OFF_KEY, TEMPLATE_SITES_OFF_KEY, LEARNED_KEY, 'plantillas', 'plantillasUso', FERIADOS_KEY, 'contactosGuardados', CONTACT_ACCOUNTS_KEY]);

// «Mis datos»: una versión anterior de la extensión no conoce los campos nuevos (cargo, empresa…);
// que no los traiga no quiere decir que se borraron.
const fill = (key: string, v: unknown, base: unknown) => (key === 'miPerfil' && isObj(v) && isObj(base) ? { ...base, ...v } : v);

// Decide qué traer de Drive y qué subir. local/meta: lo de esta compu y cuándo se cambió cada dato.
// base: la última versión sincronizada (de la corrida anterior); synced: la que hay que guardar como base nueva.
export function plan(local: Record<string, unknown>, meta: Record<string, number>, remote: Snapshot | null, now: number, base: Record<string, unknown> | null = null) {
  const apply: Record<string, Entry> = {};
  const keys: Record<string, Entry> = {};
  for (const k of BACKUP_KEYS) {
    const r = remote?.keys[k];
    const lv = local[k];
    const lm = meta[k];
    if (lv === undefined || lv === null) {
      if (r) {
        apply[k] = r;
        keys[k] = r;
      }
    } else if (!r) keys[k] = { value: lv, modified: lm ?? now };
    else if (lm === undefined) {
      const value = merge(k, lv, r.value);
      const e = { value, modified: now };
      if (!same(value, lv)) apply[k] = e;
      else apply[k] = { value: lv, modified: now };
      keys[k] = e;
    } else if (same(lv, r.value)) keys[k] = { value: lv, modified: Math.max(lm, r.modified) };
    else {
      const newer = r.modified > lm ? 'r' : 'l';
      const b = base?.[k];
      const value =
        b !== undefined ? merge3(b, fill(k, lv, b), fill(k, r.value, b), newer)
        : SUMMABLE.has(k) ? merge(k, lv, r.value)
        : newer === 'r' ? r.value : lv;
      const e = same(value, r.value) ? r : same(value, lv) ? { value: lv, modified: lm } : { value, modified: now };
      if (!same(value, lv)) apply[k] = e;
      keys[k] = e;
    }
  }
  const changed = !remote || Object.keys(keys).some((k) => !remote.keys[k] || remote.keys[k]!.modified !== keys[k]!.modified || !same(remote.keys[k]!.value, keys[k]!.value));
  const snapshot: Snapshot = { app: 'corrector-plus', version: 1, savedAt: now, keys };
  const synced = Object.fromEntries(Object.entries(keys).map(([k, e]) => [k, e.value]));
  return { apply, upload: changed ? snapshot : null, synced };
}
