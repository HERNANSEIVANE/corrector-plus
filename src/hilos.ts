// Hilos de X (Twitter): lee de la página abierta las publicaciones del hilo y, si se pide, las respuestas,
// y las arma como texto para «Traducir» o «Resumir». Solo lee lo que el usuario ya puede ver en su pantalla.

export type Post = { id: string; user: string; name: string; text: string };
export type Thread = { before: Post[]; author: Post[]; replies: Post[]; partial?: boolean };

export const X_HOSTS = /^https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\//;
const STATUS = /^\/([A-Za-z0-9_]+)\/status\/(\d+)/;
export const X_PAGES = ['https://x.com/*', 'https://twitter.com/*', 'https://mobile.twitter.com/*'];
const X_HOST = /^(?:(?:www|mobile)\.)?(?:x|twitter)\.com$/;

/** El id y el link de una publicación de X, o null si el link es otra cosa. */
export function statusOf(link: string): { id: string; url: string } | null {
  try {
    const u = new URL(link, 'https://x.com');
    const m = X_HOST.test(u.hostname) ? STATUS.exec(u.pathname) : null;
    return m ? { id: m[2]!, url: `https://x.com/${m[1]}/status/${m[2]}` } : null;
  } catch {
    return null;
  }
}

// El texto tal como se ve: con saltos de línea y con los emojis, que X pone como imágenes.
function plain(el: Element): string {
  let out = '';
  for (const n of el.childNodes) {
    if (n.nodeType === 3) out += n.nodeValue ?? '';
    else if (n instanceof Element) out += n.tagName === 'IMG' ? (n.getAttribute('alt') ?? '') : n.tagName === 'BR' ? '\n' : plain(n);
  }
  return out;
}
const clean = (s: string) => s.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

// La publicación citada va adentro de otra, en un recuadro que hace de link. Los links comunes (el nombre,
// la fecha) también llevan role="link" en X: esos no son una cita.
const quoteOf = (el: Element, article: Element) => {
  const box = el.closest('[role="link"]:not(a)');
  return box && box !== article && article.contains(box) ? box : null;
};
const handleOf = (box: Element) => /@([A-Za-z0-9_]+)/.exec(plain(box.querySelector('[data-testid="User-Name"]') ?? box))?.[1] ?? '';

/** Los datos de una publicación, o null si no lo es (la publicidad no tiene fecha con link). */
export function readPost(article: Element): Post | null {
  const time = [...article.querySelectorAll('a[href*="/status/"]')].find((a) => a.querySelector('time') && !quoteOf(a, article));
  const m = time && STATUS.exec(new URL(time.getAttribute('href')!, 'https://x.com').pathname);
  if (!m) return null;
  const user = m[1]!;
  const texts = [...article.querySelectorAll('[data-testid="tweetText"]')];
  const own = texts.find((t) => !quoteOf(t, article));
  const quoted = texts.find((t) => quoteOf(t, article));
  const alts = [...article.querySelectorAll('[data-testid="tweetPhoto"] img')]
    .map((i) => clean(i.getAttribute('alt') ?? ''))
    .filter((a) => a && !/^(?:imagen?|image|embedded video)$/i.test(a));
  const lines = [own ? clean(plain(own)) : ''];
  if (quoted) lines.push(`Cita a @${handleOf(quoteOf(quoted, article)!)}: «${clean(plain(quoted))}»`);
  if (alts.length) lines.push(...alts.map((a) => `[Imagen: ${a}]`));
  const text = lines.filter(Boolean).join('\n');
  const name = clean(plain(article.querySelector('[data-testid="User-Name"] a') ?? article.ownerDocument.createElement('i'))) || user;
  return { id: m[2]!, user, name, text: text || '[Sin texto: imagen o video]' };
}

/** Separa lo leído, que viene en el orden de la página: lo anterior, el hilo seguido del autor y las respuestas. */
export function buildThread(posts: Post[], id: string): Thread | null {
  const at = posts.findIndex((p) => p.id === id);
  if (at < 0) return null;
  const same = (i: number) => posts[i]?.user.toLowerCase() === posts[at]!.user.toLowerCase();
  let from = at;
  let to = at;
  while (same(from - 1)) from--;
  while (same(to + 1)) to++;
  return { before: posts.slice(0, from), author: posts.slice(from, to + 1), replies: posts.slice(to + 1) };
}

// Los renglones que solo ordenan (quién escribe, los títulos y el link) van sin traducir.
const HEADING = /^(?:Hilo de @\w+(?: \(.*\))?|Respuestas \(\d+\)|Publicación anterior|\d+\/\d+ · @\w+|@\w+|https?:\/\/\S+)$/;
export const isHeading = (line: string) => HEADING.test(line.trim());
export const isThreadText = (text: string) => /^Hilo de @\w+/.test(text);

export function threadText(t: Thread, url: string, withReplies: boolean): string {
  const user = t.author[0]!.user;
  const out = [`Hilo de @${user}`, url];
  if (withReplies) for (const p of t.before) out.push('Publicación anterior', `@${p.user}`, p.text);
  t.author.forEach((p, i) => out.push(t.author.length > 1 ? `${i + 1}/${t.author.length} · @${p.user}` : `@${p.user}`, p.text));
  if (withReplies && t.replies.length) {
    out.push(`Respuestas (${t.replies.length})`);
    for (const p of t.replies) out.push(`@${p.user}`, p.text);
  }
  return out.join('\n\n');
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export type CollectOpts = { replies: boolean; user?: string; max?: number; ms?: number; step?: number; stopped?(): boolean; onProgress?(n: number): void };

// X deja en la página solo lo que está a la vista: hay que ir bajando y guardar cada publicación al pasar.
export async function collectThread(doc: Document, id: string, o: CollectOpts): Promise<Thread | null> {
  const win = doc.defaultView!;
  const step = o.step ?? 350;
  const end = Date.now() + (o.ms ?? 90_000);
  const start = win.scrollY;
  const posts: Post[] = [];
  const seen = new Set<string>();
  const clicked = new WeakSet<Element>();
  let over = false;
  // Una publicación editada cambia de número: si la del link no aparece, vale la primera de su autor.
  const find = (sure: boolean) => {
    const t = buildThread(posts, id);
    const first = t || !sure || !o.user ? undefined : posts.find((p) => p.user.toLowerCase() === o.user!.toLowerCase());
    return t ?? (first ? buildThread(posts, first.id) : null);
  };
  const articles = () => [...doc.querySelectorAll('article[data-testid="tweet"]')];
  // «Descubrir más»: lo que sigue a ese título son recomendaciones, no respuestas.
  const limit = () => (seen.has(id) || articles().some((a) => readPost(a)?.id === id) ? [...doc.querySelectorAll('[data-testid="cellInnerDiv"] h2')].at(-1) : undefined);
  const after = (el: Element, mark: Element) => !!(mark.compareDocumentPosition(el) & 4);

  const read = () => {
    const cut = limit();
    // Lo nuevo va después de lo que tiene arriba en la página: «Mostrar más» agrega en el medio.
    let last = -1;
    for (const a of articles()) {
      if (cut && after(a, cut)) break;
      const p = readPost(a);
      if (!p) continue;
      const more = a.querySelector<HTMLElement>('button[data-testid="tweet-text-show-more-link"]');
      if (more && !clicked.has(more)) {
        // Texto cortado: se despliega y se lee en la vuelta siguiente.
        clicked.add(more);
        more.click();
      }
      if (seen.has(p.id)) {
        last = posts.findIndex((x) => x.id === p.id);
        if (p.text.length > posts[last]!.text.length) posts[last]!.text = p.text;
      } else {
        seen.add(p.id);
        last = last < 0 ? posts.length : last + 1;
        posts.splice(last, 0, p);
      }
    }
    over = !!cut;
  };
  // «Mostrar más respuestas»: un renglón de la lista que es solo un botón, sin publicación adentro.
  const expand = () => {
    const cut = limit();
    for (const cell of doc.querySelectorAll('[data-testid="cellInnerDiv"]')) {
      if (cut && after(cell, cut)) break;
      if (cell.querySelector('article')) continue;
      const b = cell.querySelector<HTMLElement>('button, [role="button"]');
      if (!b || clicked.has(b) || b.closest('a') || !/^(?:mostrar|ver|show|view)\b.*(?:respuesta|repl|más|more|hilo|thread)/i.test(clean(plain(b)))) continue;
      if (/spam|ofensiv|offensive/i.test(plain(cell))) continue;
      clicked.add(b);
      b.click();
      return true;
    }
    return false;
  };

  try {
    // Se lee desde arriba: la publicación puede tener otras antes, o el usuario puede haber bajado.
    const patience = Date.now() + Math.min(15_000, o.ms ?? 90_000);
    let top = false;
    while (!top || !articles().length) {
      if (articles().length) {
        win.scrollTo(0, 0);
        top = true;
      }
      if (Date.now() > patience || o.stopped?.()) return null;
      await sleep(step);
    }
    let quiet = 0;
    let rounds = 0;
    let partial = false;
    for (;;) {
      const n = posts.length;
      const y = win.scrollY;
      read();
      o.onProgress?.(posts.length);
      const opened = expand();
      const t = find(++rounds > 10);
      // Sin respuestas alcanza con llegar a la primera de otra persona.
      if (!opened && (over || (!o.replies && t && t.replies.length))) break;
      if (o.stopped?.() || Date.now() > end || posts.length >= (o.max ?? 200)) {
        partial = true;
        break;
      }
      if (!opened) win.scrollBy(0, Math.max(300, win.innerHeight * 0.7));
      await sleep(step);
      quiet = opened || posts.length > n || win.scrollY !== y ? 0 : quiet + 1;
      if (quiet >= 8) break;
    }
    // Un texto recién desplegado, que se lea completo.
    await sleep(step);
    read();
    const t = find(true);
    return t && { ...t, partial };
  } finally {
    win.scrollTo(0, start);
  }
}

/** Cartel con el avance mientras se lee, con «Detener» (se usa lo leído hasta ahí). */
export function progressBox(doc: Document): { show(n: number): void; stopped(): boolean; close(): void } {
  let off = false;
  const box = doc.createElement('div');
  box.className = 'corrector-hilo';
  box.setAttribute('role', 'status');
  box.style.cssText = 'position:fixed;z-index:2147483647;right:20px;bottom:20px;padding:12px 16px;border-radius:10px;background:#1f2937;color:#fff;font:14px system-ui,sans-serif;box-shadow:0 4px 16px #0006;display:flex;gap:12px;align-items:center';
  const label = doc.createElement('span');
  label.textContent = 'Leyendo el hilo…';
  const stop = doc.createElement('button');
  stop.type = 'button';
  stop.textContent = 'Detener';
  stop.style.cssText = 'border:0;border-radius:6px;padding:5px 10px;background:#fff;color:#111;font:inherit;cursor:pointer';
  stop.addEventListener('click', () => (off = true));
  box.append(label, stop);
  doc.body.append(box);
  return {
    show: (n) => void (label.textContent = `Leyendo el hilo… ${n} ${n === 1 ? 'publicación' : 'publicaciones'}`),
    stopped: () => off,
    close: () => box.remove(),
  };
}
