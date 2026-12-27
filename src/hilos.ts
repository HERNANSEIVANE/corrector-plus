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
    else if (n instanceof Element && n.tagName !== 'BUTTON') out += n.tagName === 'IMG' ? (n.getAttribute('alt') ?? '') : n.tagName === 'BR' ? '\n' : plain(n);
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
const handleOf = (box: Element) => {
  const own = [...box.querySelectorAll('span, div, a')].map((e) => /^@([A-Za-z0-9_]+)$/.exec(clean(plain(e)))?.[1]).find(Boolean);
  return own ?? /@([A-Za-z0-9_]+)/.exec(plain(box))?.[1] ?? '';
};
// X tiene dos versiones de la página. La anterior marca todo con data-testid y la fecha con <time>. La nueva
// (diciembre de 2026) no tiene nada de eso: la fecha es un link a la publicación y el texto lleva su idioma.
const isOld = (article: Element) => article.hasAttribute('data-testid');
const EXACT = /^\/([A-Za-z0-9_]+)\/status\/(\d+)\/?$/;
const pathOf = (a: Element) => new URL(a.getAttribute('href')!, 'https://x.com').pathname;
const AD = /^(?:Anuncio|Promocionado|Ad|Promoted|Anúncio|Promovido)$/;

// Los textos de la publicación y de la que cita. En la página nueva, si el propio no lleva idioma (por ejemplo,
// traducido por X), es el bloque de texto más largo que no sea un link (el nombre lo es).
function textsOf(article: Element): Element[] {
  if (isOld(article)) return [...article.querySelectorAll('[data-testid="tweetText"]')];
  const marked = [...article.querySelectorAll('[dir][lang]')];
  if (marked.some((t) => !quoteOf(t, article))) return marked;
  const loose = [...article.querySelectorAll('[dir="auto"]')].filter((t) => !t.closest('a, button') && !quoteOf(t, article) && plain(t).trim());
  loose.sort((a, b) => plain(b).length - plain(a).length);
  return [...loose.slice(0, 1), ...marked];
}

// Una imagen que falta leer: «Traducir y revisar» la cambia por lo que dice o muestra.
export const IMAGE_MARK = /\[Imagen sin leer: (https:\/\/pbs\.twimg\.com\/[^\s\]]+)\]/g;
const NO_ALT = /^(?:imagen?|image|embedded video|imagen de tarjeta|card image)$/i;

/** Los datos de una publicación, o null si no lo es (la publicidad). */
export function readPost(article: Element): Post | null {
  const old = isOld(article);
  const links = [...article.querySelectorAll('a[href*="/status/"]')].filter((a) => !quoteOf(a, article));
  const link = old ? links.find((a) => a.querySelector('time')) : links.find((a) => EXACT.test(pathOf(a)));
  const m = link && STATUS.exec(pathOf(link));
  if (!m) return null;
  // Toda la página lleva idioma: importa solo el texto de adentro de la publicación.
  const inText = (e: Element) => textsOf(article).some((t) => t.contains(e));
  if (!old && [...article.querySelectorAll('span, div')].some((e) => !e.children.length && AD.test(e.textContent!.trim()) && !inText(e))) return null;
  const user = m[1]!;
  const texts = textsOf(article);
  const own = texts.find((t) => !quoteOf(t, article));
  const quoted = texts.find((t) => quoteOf(t, article));
  // Con descripción del autor (o el título de un link) alcanza; si no, queda la marca para leer la imagen.
  const alts = [...article.querySelectorAll('[data-testid="tweetPhoto"] img, img[src*="/media/"], img[src*="/card_img/"]')]
    .filter((i) => old || !quoteOf(i, article))
    .map((i) => {
      const alt = clean(i.getAttribute('alt') ?? '');
      const src = i.getAttribute('src') ?? '';
      if (alt && !NO_ALT.test(alt)) return src.includes('/card_img/') ? `[Link: ${alt}]` : `[Imagen: ${alt}]`;
      return /^https:\/\/pbs\.twimg\.com\/(?:media|card_img)\//.test(src) ? `[Imagen sin leer: ${src}]` : '';
    })
    .filter((a, i, all) => a && all.indexOf(a) === i);
  const lines = [own ? clean(plain(own)) : ''];
  if (quoted) lines.push(`Cita a @${handleOf(quoteOf(quoted, article)!)}: «${clean(plain(quoted))}»`);
  if (alts.length) lines.push(...alts);
  const text = lines.filter(Boolean).join('\n');
  const named = old
    ? article.querySelector('[data-testid="User-Name"] a')
    : [...article.querySelectorAll('a[href]')].find((a) => pathOf(a).toLowerCase() === `/${user.toLowerCase()}` && !/^@?$/.test(clean(plain(a))) && !clean(plain(a)).startsWith('@'));
  const name = (named && clean(plain(named))) || user;
  return { id: m[2]!, user, name, text: text || '[Sin texto: imagen o video]' };
}
// «Mostrar más» de un texto cortado: en la página nueva es el botón que está adentro del texto.
const moreButton = (article: Element) =>
  isOld(article)
    ? article.querySelector<HTMLElement>('button[data-testid="tweet-text-show-more-link"]')
    : (textsOf(article).find((t) => !quoteOf(t, article))?.querySelector<HTMLElement>('button') ?? null);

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
export type CollectOpts = { replies: boolean; user?: string; wait?: number; settle?: number; max?: number; ms?: number; step?: number; stopped?(): boolean; onProgress?(n: number): void };

// X deja en la página solo lo que está a la vista: hay que ir bajando y guardar cada publicación al pasar.
export async function collectThread(doc: Document, id: string, o: CollectOpts): Promise<Thread | null> {
  const win = doc.defaultView!;
  const step = o.step ?? 350;
  const end = Date.now() + (o.ms ?? 90_000);
  const start = win.scrollY;
  const posts: Post[] = [];
  const seen = new Set<string>();
  const clicked = new WeakSet<Element>();
  // Recién abierta, la página muestra los botones antes de que respondan: se vuelve a tocar si no pasó nada.
  const tries = new WeakMap<Element, { n: number; at: number }>();
  let over = false;
  // Una publicación editada cambia de número: si la del link no aparece, vale la primera de su autor.
  const find = (sure: boolean) => {
    const t = buildThread(posts, id);
    const first = t || !sure || !o.user ? undefined : posts.find((p) => p.user.toLowerCase() === o.user!.toLowerCase());
    return t ?? (first ? buildThread(posts, first.id) : null);
  };
  const articles = () => [...doc.querySelectorAll('article')].filter((a) => !a.parentElement!.closest('article'));
  const after = (el: Element, mark: Element) => !!(mark.compareDocumentPosition(el) & 4);
  // «Descubrir más»: lo que sigue a ese título son recomendaciones, no respuestas.
  const limit = () => {
    const focal = articles().find((a) => readPost(a)?.id === id);
    if (!focal && !seen.has(id)) return undefined;
    return (
      [...doc.querySelectorAll('[data-testid="cellInnerDiv"] h2')].at(-1) ??
      [...doc.querySelectorAll('main h2, main [role="heading"]')].find((t) => !t.closest('article') && /descubr|discover|relacionad|related|recomend|recommend|suger|suggest/i.test(plain(t)) && (!focal || after(t, focal)))
    );
  };

  // Tocado, pero con el botón todavía a la vista: el texto sigue cortado.
  const pending = (a: Element) => {
    const b = moreButton(a);
    return !!b && (tries.get(b)?.n ?? 0) > 0;
  };
  const read = () => {
    const cut = limit();
    // Lo nuevo va después de lo que tiene arriba en la página: «Mostrar más» agrega en el medio.
    let last = -1;
    for (const a of articles()) {
      if (cut && after(a, cut)) break;
      const p = readPost(a);
      if (!p) continue;
      const more = moreButton(a);
      const done = more && (tries.get(more) ?? { n: 0, at: 0 });
      if (more && done && done.n < 6 && Date.now() - done.at > 4 * step) {
        // Texto cortado: se despliega y se lee en una vuelta siguiente.
        tries.set(more, { n: done.n + 1, at: Date.now() });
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
    for (const cell of doc.querySelectorAll('[data-testid="cellInnerDiv"], main li')) {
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
    const patience = Date.now() + Math.min(o.wait ?? 15_000, o.ms ?? 90_000);
    let top = false;
    while (!top || !articles().length) {
      if (articles().length) {
        win.scrollTo(0, 0);
        top = true;
      }
      if (Date.now() > patience || o.stopped?.()) return null;
      await sleep(step);
    }
    // Recién abierta: no se toca nada hasta que X termine de armar la página, o sus botones quedan sin responder.
    if (o.settle) await sleep(o.settle);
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
    // Los textos recién desplegados, que se lean completos: X puede tardar unos segundos en traer el resto.
    const wait = Date.now() + 25 * step;
    do {
      await sleep(step);
      read();
    } while (articles().some((a) => pending(a)) && Date.now() < wait && !o.stopped?.());
    const t = find(true);
    return t && { ...t, partial };
  } finally {
    win.scrollTo(0, start);
  }
}

/** Cartel con el avance mientras se lee, con «Detener» (se usa lo leído hasta ahí). */
export function progressBox(doc: Document): { show(n: number): void; stopped(): boolean; close(): void } {
  let off = false;
  let on = false;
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
  return {
    // Se agrega recién con la primera publicación leída: antes, rompe el armado de la página de X.
    show(n) {
      label.textContent = `Leyendo el hilo… ${n} ${n === 1 ? 'publicación' : 'publicaciones'}`;
      if (!on) doc.body.append(box);
      on = true;
    },
    stopped: () => off,
    close: () => box.remove(),
  };
}

/** Red de seguridad si X vuelve a cambiar la página: el texto que se ve en la columna del medio. */
export function visibleText(doc: Document, url: string): string | null {
  const main = doc.querySelector<HTMLElement>('main') ?? doc.querySelector<HTMLElement>('[role="main"]');
  const text = clean(main?.innerText ?? '');
  return text.length > 80 ? `Hilo de @${url.split('/')[3]}\n\n${url}\n\n${text}` : null;
}
