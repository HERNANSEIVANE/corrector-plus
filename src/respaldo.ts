// Copia de seguridad en Google Drive: qué se guarda y cómo se combinan dos compus.
// Cada dato (palabras, plantillas, ajustes…) gana por fecha: el último que se cambió, en cualquier compu.
// La primera vez en una compu con datos propios, se suman en vez de pisarse.
import { parseLearned } from './learned';
import { mergeTemplates, parseStore, parseUsage } from './plantillas';
import { cleanWords, LANG_KEY, LEARNED_KEY, LEVEL_KEY, mergeImport, RULES_OFF_KEY, WORDS_KEY } from './prefs';
import { FERIADOS_KEY, parseOverrides } from './feriados';

export const ACCOUNT_KEY = 'cuentaGoogle';
export const CONTACT_ACCOUNTS_KEY = 'cuentasContactos';
export const SYNC_META_KEY = 'respaldoFechas';
export const SYNC_STATE_KEY = 'respaldoEstado';

export const BACKUP_KEYS = [
  WORDS_KEY, LEARNED_KEY, RULES_OFF_KEY, LANG_KEY, LEVEL_KEY,
  'plantillas', 'plantillasUso', 'miPerfil', 'plantillasBoton', FERIADOS_KEY, CONTACT_ACCOUNTS_KEY, 'contactosGuardados',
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

// Decide qué traer de Drive y qué subir. local/meta: lo de esta compu y cuándo se cambió cada dato.
export function plan(local: Record<string, unknown>, meta: Record<string, number>, remote: Snapshot | null, now: number) {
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
    } else if (r.modified > lm) {
      apply[k] = r;
      keys[k] = r;
    } else keys[k] = { value: lv, modified: lm };
  }
  const changed = !remote || Object.keys(keys).some((k) => !remote.keys[k] || remote.keys[k]!.modified !== keys[k]!.modified || !same(remote.keys[k]!.value, keys[k]!.value));
  const snapshot: Snapshot = { app: 'corrector-plus', version: 1, savedAt: now, keys };
  return { apply, upload: changed ? snapshot : null };
}
