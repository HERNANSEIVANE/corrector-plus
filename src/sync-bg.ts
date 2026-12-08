// Segundo plano: copia automática en Drive y contactos de Google de varias cuentas.
import { BOOK_KEY, parseAccounts } from './contactos';
import { fetchContacts, forgetTokens, getToken, GoogleError, readBackup, SCOPE_CONTACTS, SCOPE_LOGIN, writeBackup } from './google';
import { cleanWords } from './prefs';
import { ACCOUNT_KEY, BACKUP_KEYS, CONTACT_ACCOUNTS_KEY, parseSnapshot, plan, SYNC_BASE_KEY, SYNC_META_KEY, SYNC_STATE_KEY, type SyncState } from './respaldo';

const local = chrome.storage.local;
const isBackupKey = (k: string) => (BACKUP_KEYS as readonly string[]).includes(k);

async function account(): Promise<string | null> {
  const a = (await local.get(ACCOUNT_KEY))[ACCOUNT_KEY] as { email?: string } | undefined;
  return a?.email ?? null;
}

// Fechas de cambio de cada dato. Lo que llega desde Drive no cuenta como cambio de esta compu.
const suppress = new Map<string, number>();
let metaChain: Promise<void> = Promise.resolve();
function touch(keys: string[]) {
  metaChain = metaChain.then(async () => {
    const meta = ((await local.get(SYNC_META_KEY))[SYNC_META_KEY] ?? {}) as Record<string, number>;
    for (const k of keys) meta[k] = Date.now();
    await local.set({ [SYNC_META_KEY]: meta });
  });
}

async function setState(s: Partial<SyncState>) {
  const cur = ((await local.get(SYNC_STATE_KEY))[SYNC_STATE_KEY] ?? { last: 0, error: '' }) as SyncState;
  await local.set({ [SYNC_STATE_KEY]: { ...cur, ...s } });
}

let running: Promise<SyncState> | null = null;
export function syncNow(interactive = false): Promise<SyncState> {
  running ??= (async () => {
    try {
      const email = await account();
      if (!email) return { last: 0, error: 'Sin cuenta de Google.' };
      const { token } = await getToken(SCOPE_LOGIN, { interactive, email });
      const remote = parseSnapshot(await readBackup(token));
      await metaChain;
      const got = await local.get(null);
      const meta = (got[SYNC_META_KEY] ?? {}) as Record<string, number>;
      const base = (got[SYNC_BASE_KEY] ?? null) as Record<string, unknown> | null;
      const p = plan(got, meta, remote, Date.now(), base);
      const entries = Object.entries(p.apply);
      if (entries.length) {
        // Solo se escriben los que cambian (si el valor es igual, el navegador no avisa y el aviso quedaría colgado).
        const changed = entries.filter(([k, e]) => JSON.stringify(got[k]) !== JSON.stringify(e.value));
        for (const [k] of changed) suppress.set(k, (suppress.get(k) ?? 0) + 1);
        setTimeout(() => {
          for (const [k] of changed) suppress.delete(k);
        }, 5000);
        if (changed.length) await local.set(Object.fromEntries(changed.map(([k, e]) => [k, e.value])));
        await metaChain;
        const m2 = ((await local.get(SYNC_META_KEY))[SYNC_META_KEY] ?? {}) as Record<string, number>;
        for (const [k, e] of entries) m2[k] = e.modified;
        await local.set({ [SYNC_META_KEY]: m2 });
      }
      if (p.upload) await writeBackup(token, p.upload);
      // Lo que quedó igual en esta compu y en Drive es la base de la próxima fusión.
      await local.set({ [SYNC_BASE_KEY]: p.synced });
      const state = { last: Date.now(), error: '' };
      await setState(state);
      return state;
    } catch (err) {
      const error = err instanceof GoogleError && err.code === 'sin-sesion' ? 'Hay que volver a entrar con Google.' : `No se pudo hacer la copia: ${(err as Error).message}`;
      await setState({ error });
      return { last: 0, error };
    } finally {
      running = null;
    }
  })();
  return running;
}

// ---- Contactos ----

const readBook = async () => parseAccounts((await local.get(BOOK_KEY))[BOOK_KEY]);
const contactAccounts = async () => cleanWords((await local.get(CONTACT_ACCOUNTS_KEY))[CONTACT_ACCOUNTS_KEY]);

async function refreshContacts(email: string, interactive: boolean): Promise<number> {
  const scopes = email === (await account()) ? SCOPE_LOGIN : SCOPE_CONTACTS;
  const book = await readBook();
  try {
    const { token } = await getToken(scopes, { interactive, email });
    const items = await fetchContacts(token);
    book[email] = { imported: Date.now(), items };
    await local.set({ [BOOK_KEY]: { cuentas: book } });
    return items.length;
  } catch (err) {
    book[email] = { imported: book[email]?.imported ?? 0, items: book[email]?.items ?? [], error: err instanceof GoogleError && err.code === 'sin-sesion' ? 'Volvé a conectar esta cuenta.' : (err as Error).message };
    await local.set({ [BOOK_KEY]: { cuentas: book } });
    throw err;
  }
}

async function addContactAccount(email: string) {
  const list = await contactAccounts();
  if (!list.includes(email)) await local.set({ [CONTACT_ACCOUNTS_KEY]: [...list, email] });
}

async function refreshAll() {
  for (const email of await contactAccounts()) await refreshContacts(email, false).catch(() => {});
}

type Msg = { type?: string; email?: string; interactive?: boolean };
const fail = (err: unknown) => ({ ok: false, error: err instanceof GoogleError ? err.message : String((err as Error)?.message ?? err), code: err instanceof GoogleError ? err.code : 'fallo' });

// Mensajes de las páginas de opciones y plantillas. Devuelve true si lo atiende.
export function handleGoogle(msg: Msg, reply: (r: unknown) => void): boolean {
  const run = (f: () => Promise<unknown>) => {
    void f().then(reply, (err) => reply(fail(err)));
    return true;
  };
  switch (msg.type) {
    case 'googleLogin':
      return run(async () => {
        const { email } = await getToken(SCOPE_LOGIN, { interactive: true });
        await local.set({ [ACCOUNT_KEY]: { email } });
        await addContactAccount(email);
        const state = await syncNow();
        const count = await refreshContacts(email, false).catch(() => 0);
        return { ok: true, email, state, count };
      });
    case 'googleLogout':
      return run(async () => {
        const email = await account();
        if (email) forgetTokens(email);
        await local.set({ [ACCOUNT_KEY]: null, [SYNC_STATE_KEY]: { last: 0, error: '' }, [SYNC_BASE_KEY]: null });
        return { ok: true };
      });
    case 'syncNow':
      return run(async () => ({ ok: true, state: await syncNow(msg.interactive) }));
    case 'contactsAdd':
      return run(async () => {
        const { email } = await getToken(SCOPE_CONTACTS, { interactive: true });
        await addContactAccount(email);
        return { ok: true, email, count: await refreshContacts(email, false) };
      });
    case 'contactsRefresh':
      return run(async () => {
        if (!msg.email) return { ok: true, count: (await refreshAll(), 0) };
        return { ok: true, count: await refreshContacts(msg.email, !!msg.interactive) };
      });
    case 'contactsRemove':
      return run(async () => {
        const email = msg.email ?? '';
        forgetTokens(email);
        await local.set({ [CONTACT_ACCOUNTS_KEY]: (await contactAccounts()).filter((e) => e !== email) });
        const book = await readBook();
        delete book[email];
        await local.set({ [BOOK_KEY]: { cuentas: book } });
        return { ok: true };
      });
    default:
      return false;
  }
}

export function startSync() {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const keys = Object.keys(changes).filter((k) => {
      if (!isBackupKey(k)) return false;
      const n = suppress.get(k);
      if (n) {
        if (n === 1) suppress.delete(k);
        else suppress.set(k, n - 1);
        return false;
      }
      return true;
    });
    if (!keys.length) return;
    touch(keys);
    // Se sube medio minuto después del último cambio (varios cambios seguidos van juntos).
    void account().then((email) => email && chrome.alarms.create('respaldo-subir', { delayInMinutes: 0.5 }));
    // Una cuenta de contactos nueva en otra compu: se trae acá.
    if (keys.includes(CONTACT_ACCOUNTS_KEY)) void refreshAll();
  });
  chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === 'respaldo' || a.name === 'respaldo-subir') void syncNow();
    if (a.name === 'contactos') void refreshAll();
  });
  // Cada 5 minutos trae lo de la otra compu (y sube lo pendiente): así lo que agregás en una aparece enseguida en la otra.
  chrome.alarms.create('respaldo', { periodInMinutes: 5 });
  chrome.alarms.create('contactos', { periodInMinutes: 720 });
  chrome.runtime.onStartup.addListener(() => void syncNow());
}
