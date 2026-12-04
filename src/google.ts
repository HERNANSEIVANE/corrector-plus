// Conexión con Google: login (OAuth), copia de seguridad en el Drive del usuario (carpeta oculta de la
// app) y lectura de sus contactos. Varias cuentas: cada una se pide con su email (login_hint).
import type { BookEntry } from './contactos';
import { phoneKey } from './contactos';

export const CLIENT_ID = '330287733461-4r77740h95lnukgs8sq0hhipaec9bt8n.apps.googleusercontent.com';
export const SCOPE_LOGIN = ['openid', 'email', 'profile', 'https://www.googleapis.com/auth/drive.appdata', 'https://www.googleapis.com/auth/contacts.readonly'];
export const SCOPE_CONTACTS = ['openid', 'email', 'https://www.googleapis.com/auth/contacts.readonly'];
export const BACKUP_FILE = 'corrector-plus.json';

type Token = { token: string; expires: number; email: string; scopes: string };
const tokens = new Map<string, Token>();

export type AuthError = 'cancelado' | 'sin-sesion' | 'fallo';
export class GoogleError extends Error {
  constructor(
    public code: AuthError | 'api',
    msg: string,
  ) {
    super(msg);
  }
}

function authUrl(scopes: string[], interactive: boolean, email?: string): string {
  const p = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'token',
    redirect_uri: chrome.identity.getRedirectURL(),
    scope: scopes.join(' '),
    include_granted_scopes: 'true',
    prompt: interactive ? (email ? 'consent' : 'select_account consent') : 'none',
  });
  if (email) p.set('login_hint', email);
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function userEmail(token: string): Promise<string> {
  const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new GoogleError('api', `Google respondió ${r.status}`);
  const j = (await r.json()) as { email?: string };
  return (j.email ?? '').toLowerCase();
}

// Pide un token. Sin «interactive» no muestra nada: sirve si la cuenta ya dio permiso y sigue abierta en el navegador.
export async function getToken(scopes: string[], opts: { interactive: boolean; email?: string }): Promise<Token> {
  const key = `${opts.email ?? ''}|${scopes.join(' ')}`;
  const cached = tokens.get(key);
  if (cached && cached.expires > Date.now() + 60_000) return cached;
  let redirect: string | undefined;
  try {
    redirect = await chrome.identity.launchWebAuthFlow({ url: authUrl(scopes, opts.interactive, opts.email), interactive: opts.interactive });
  } catch (err) {
    const msg = String((err as Error)?.message ?? err);
    if (/did not approve|canceled|cancelled|closed/i.test(msg)) throw new GoogleError('cancelado', 'Se canceló el ingreso a Google.');
    if (!opts.interactive) throw new GoogleError('sin-sesion', 'Hay que volver a entrar con Google.');
    throw new GoogleError('fallo', msg);
  }
  const frag = new URLSearchParams((redirect ?? '').split('#')[1] ?? '');
  const token = frag.get('access_token');
  if (!token) {
    const e = frag.get('error') ?? new URLSearchParams((redirect ?? '').split('?')[1] ?? '').get('error');
    throw new GoogleError(e === 'access_denied' ? 'cancelado' : opts.interactive ? 'fallo' : 'sin-sesion', e ?? 'Google no devolvió acceso.');
  }
  const email = opts.email ?? (await userEmail(token));
  const t: Token = { token, email, scopes: frag.get('scope') ?? scopes.join(' '), expires: Date.now() + Number(frag.get('expires_in') ?? 3600) * 1000 };
  tokens.set(`${email}|${scopes.join(' ')}`, t);
  tokens.set(key, t);
  return t;
}

export const forgetTokens = (email?: string) => {
  for (const [k, t] of tokens) if (!email || t.email === email) tokens.delete(k);
};

async function api(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const r = await fetch(url, { ...init, headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` } });
  if (r.status === 401) {
    forgetTokens();
    throw new GoogleError('sin-sesion', 'Hay que volver a entrar con Google.');
  }
  if (!r.ok) throw new GoogleError('api', `Google respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r;
}

// ---- Drive: carpeta oculta de la app ----

async function findBackup(token: string): Promise<string | null> {
  const q = new URLSearchParams({ spaces: 'appDataFolder', q: `name='${BACKUP_FILE}' and trashed=false`, fields: 'files(id,modifiedTime)', orderBy: 'modifiedTime desc' });
  const j = (await (await api(token, `https://www.googleapis.com/drive/v3/files?${q}`)).json()) as { files?: Array<{ id: string }> };
  return j.files?.[0]?.id ?? null;
}

export async function readBackup(token: string): Promise<unknown> {
  const id = await findBackup(token);
  if (!id) return null;
  return (await api(token, `https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).json();
}

export async function writeBackup(token: string, data: unknown): Promise<void> {
  const body = JSON.stringify(data);
  const id = await findBackup(token);
  if (id) {
    await api(token, `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
    return;
  }
  const boundary = `cp${Date.now()}`;
  const multipart = [
    `--${boundary}`, 'Content-Type: application/json; charset=UTF-8', '', JSON.stringify({ name: BACKUP_FILE, parents: ['appDataFolder'] }),
    `--${boundary}`, 'Content-Type: application/json', '', body, `--${boundary}--`, '',
  ].join('\r\n');
  await api(token, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body: multipart });
}

// ---- Contactos ----

type Person = {
  names?: Array<{ displayName?: string; unstructuredName?: string }>;
  emailAddresses?: Array<{ value?: string }>;
  phoneNumbers?: Array<{ value?: string; canonicalForm?: string }>;
  organizations?: Array<{ name?: string; title?: string }>;
};

export const personToEntry = (p: Person): BookEntry | null => {
  const n = (p.names?.[0]?.unstructuredName || p.names?.[0]?.displayName || '').trim();
  if (!n) return null;
  return {
    n,
    t: p.organizations?.[0]?.title?.trim() ?? '',
    e: p.organizations?.[0]?.name?.trim() ?? '',
    ph: [...new Set((p.phoneNumbers ?? []).map((x) => phoneKey(x.canonicalForm || x.value || '')).filter(Boolean))],
    em: [...new Set((p.emailAddresses ?? []).map((x) => (x.value ?? '').trim().toLowerCase()).filter((x) => x.includes('@')))],
  };
};

export async function fetchContacts(token: string): Promise<BookEntry[]> {
  const out: BookEntry[] = [];
  let page = '';
  for (let i = 0; i < 200; i++) {
    const q = new URLSearchParams({ personFields: 'names,emailAddresses,phoneNumbers,organizations', pageSize: '1000', sortOrder: 'LAST_MODIFIED_DESCENDING' });
    if (page) q.set('pageToken', page);
    const j = (await (await api(token, `https://people.googleapis.com/v1/people/me/connections?${q}`)).json()) as { connections?: Person[]; nextPageToken?: string };
    for (const p of j.connections ?? []) {
      const e = personToEntry(p);
      if (e) out.push(e);
    }
    if (!j.nextPageToken) break;
    page = j.nextPageToken;
  }
  return out;
}
