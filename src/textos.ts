// Textos largos: partirlos en tramos que la IA local pueda procesar, traducirlos con la Translator API
// de Chrome y sacar el texto legible de una página web (para cuando se pega un link).

export type Piece = { body: string; tail: string };

const SENTENCE = /[^.!?…]+(?:[.!?…]+["»”')\]]*)?\s*/g;

// Parte el texto por párrafos (se conservan los saltos tal cual) y los párrafos largos por oraciones,
// sin pasar de `max` caracteres. Unir body + tail de todos los tramos devuelve el texto original.
export function splitChunks(text: string, max = 1500): Piece[] {
  const out: Piece[] = [];
  const parts = text.split(/(\r?\n[\t \r\n]*)/);
  for (let i = 0; i < parts.length; i += 2) {
    const para = parts[i] ?? '';
    const sep = parts[i + 1] ?? '';
    if (!para.trim()) {
      // Párrafo vacío (o solo espacios): se suma al separador anterior.
      if (out.length) out[out.length - 1]!.tail += para + sep;
      else if (para + sep) out.push({ body: '', tail: para + sep });
      continue;
    }
    const lead = /^\s*/.exec(para)![0];
    if (lead) {
      if (out.length) out[out.length - 1]!.tail += lead;
      else out.push({ body: '', tail: lead });
    }
    const core = para.slice(lead.length);
    const pieces = core.length <= max ? [core] : packSentences(core, max);
    pieces.forEach((p, k) => {
      const trail = /\s*$/.exec(p)![0];
      out.push({ body: p.slice(0, p.length - trail.length), tail: trail + (k === pieces.length - 1 ? sep : '') });
    });
  }
  return out;
}

function packSentences(para: string, max: number): string[] {
  const sentences = para.match(SENTENCE) ?? [para];
  const out: string[] = [];
  let cur = '';
  for (const s of sentences) {
    if (cur && cur.length + s.length > max) {
      out.push(cur);
      cur = '';
    }
    // Una "oración" más larga que el máximo (sin puntos): se corta por espacios.
    if (s.length > max) {
      let rest = s;
      while (rest.length > max) {
        const cut = rest.lastIndexOf(' ', max);
        const at = cut > max / 2 ? cut + 1 : max;
        out.push(rest.slice(0, at));
        rest = rest.slice(at);
      }
      cur = rest;
    } else cur += s;
  }
  if (cur) out.push(cur);
  return out;
}

export const joinPieces = (pieces: Piece[], bodies: string[]) => pieces.map((p, i) => (bodies[i] ?? p.body) + p.tail).join('');

// ¿Lo que se pegó es solo un link?
export function asUrl(text: string): URL | null {
  const t = text.trim();
  if (!/^https?:\/\/\S+$/i.test(t)) return null;
  try {
    return new URL(t);
  } catch {
    return null;
  }
}

const NOISE = 'script,style,noscript,template,svg,canvas,iframe,form,nav,header,footer,aside,button,select,[hidden],[aria-hidden="true"],[role="navigation"],[role="banner"],[role="contentinfo"],[role="complementary"],.advertisement,.ads,.share,.social,.comments,#comments';
const BLOCKS = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,figcaption,dd,dt';
const norm = (s: string) => s.replace(/[\s ]+/g, ' ').trim();

// El texto principal de una página: título + bloques del artículo (sin menús, pies ni publicidad).
export function extractReadable(doc: Document): { title: string; text: string } {
  const title = norm(doc.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? doc.title ?? '');
  doc.querySelectorAll(NOISE).forEach((e) => e.remove());
  const articles = [...doc.querySelectorAll('article')];
  const biggest = articles.sort((a, b) => (b.textContent?.length ?? 0) - (a.textContent?.length ?? 0))[0];
  const root = biggest ?? doc.querySelector('main, [role="main"]') ?? doc.body;
  if (!root) return { title, text: '' };
  const lines: string[] = [];
  for (const el of root.querySelectorAll(BLOCKS)) {
    if (el.querySelector(BLOCKS)) continue; // contenedor: se toman sus bloques de adentro
    const t = norm(el.textContent ?? '');
    if (!t) continue;
    const heading = /^H\d$/.test(el.tagName);
    if (!heading && el.tagName !== 'LI' && t.split(' ').length < 4) continue;
    if (lines[lines.length - 1] === t) continue;
    lines.push(el.tagName === 'LI' ? `• ${t}` : t);
  }
  const text = lines.length ? lines.join('\n\n') : norm(root.textContent ?? '');
  return { title, text: title && !text.startsWith(title) ? `${title}\n\n${text}` : text };
}

// Lee los bytes de una página respetando su codificación (cabecera o <meta charset>).
export function decodeHtml(bytes: Uint8Array, contentType: string | null): string {
  const fromHeader = /charset=([\w-]+)/i.exec(contentType ?? '')?.[1];
  const sniff = new TextDecoder('latin1').decode(bytes.slice(0, 4096));
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(sniff)?.[1];
  const label = fromHeader ?? fromMeta ?? 'utf-8';
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

// ---- Traducción con la IA del navegador ----

// Los mismos tres idiomas (y nombres) que el corrector.
export const TRANSLATE_LANGS: Array<[string, string]> = [
  ['es', 'Español (Rioplatense)'],
  ['pt', 'Portugués (Brasil)'],
  ['en', 'Inglés (Estados Unidos)'],
];
export const langName = (code: string) => TRANSLATE_LANGS.find(([c]) => c === code)?.[1] ?? code;

type Avail = 'unavailable' | 'downloadable' | 'downloading' | 'available';
type Monitor = { monitor?(m: EventTarget): void };
export type TranslatorGlobals = {
  Translator?: {
    availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<Avail>;
    create(o: { sourceLanguage: string; targetLanguage: string } & Monitor): Promise<{ translate(text: string): Promise<string>; destroy(): void }>;
  };
  LanguageDetector?: {
    availability(o?: object): Promise<Avail>;
    create(o?: Monitor): Promise<{ detect(text: string): Promise<Array<{ detectedLanguage: string; confidence: number }>>; destroy(): void }>;
  };
};

export type TranslateError = 'sin-ia' | 'descargar' | 'par' | 'detectar' | 'mismo' | 'cancelado' | 'fallo';
export type TranslateResult = { ok: true; text: string; from: string } | { ok: false; error: TranslateError; detail?: string };

export const TRANSLATE_ERRORS: Record<TranslateError, string> = {
  'sin-ia': 'Este navegador no trae el traductor integrado. Funciona en Google Chrome 138 o más nuevo (Brave no lo incluye).',
  descargar: 'Falta descargar el idioma: abrí «Traducir y revisar» y tocá Traducir una vez para que Chrome lo baje.',
  par: 'Chrome todavía no traduce entre esos dos idiomas.',
  detectar: 'No pude darme cuenta del idioma del texto: elegilo en «De».',
  mismo: 'El texto ya está en ese idioma: elegí otro en «a».',
  cancelado: 'Traducción detenida.',
  fallo: 'No se pudo traducir el texto.',
};

// Idioma del texto (código corto: «es», «en», «pt»…), o null si no se sabe.
export async function detectLanguage(text: string, g: TranslatorGlobals = globalThis as TranslatorGlobals, onProgress?: (pct: number) => void): Promise<string | null> {
  if (!g.LanguageDetector) return null;
  const d = await g.LanguageDetector.create(monitorOf(onProgress));
  try {
    const [best] = await d.detect(text.slice(0, 3000));
    if (!best || best.confidence < 0.4 || best.detectedLanguage === 'und') return null;
    return best.detectedLanguage.split('-')[0]!.toLowerCase();
  } finally {
    d.destroy();
  }
}

const monitorOf = (onProgress?: (pct: number) => void): Monitor =>
  onProgress
    ? {
        monitor(m: EventTarget) {
          m.addEventListener('downloadprogress', (e) => onProgress(Math.round(((e as Event & { loaded?: number }).loaded ?? 0) * 100)));
        },
      }
    : {};

export type TranslateOpts = {
  from: string | 'auto';
  to: string;
  g?: TranslatorGlobals;
  max?: number;
  // `allowDownload`: solo cuando hubo un clic (página propia); si no, se avisa que falta bajar el idioma.
  allowDownload?: boolean;
  onProgress?: (done: number, total: number, partial: string) => void;
  onDownload?: (pct: number) => void;
  signal?: { aborted: boolean };
  // Si el detector de idioma no está o no se decide (desde un campo: el idioma de corrección).
  fallbackFrom?: string;
  // Tramos que quedan como están (en un hilo de X: quién escribe y el link).
  keep?: (body: string) => boolean;
  // Cada tramo puede estar en otro idioma (las respuestas de un hilo): lo que ya está en el de destino no se toca.
  mixed?: boolean;
};

export async function translateLong(text: string, o: TranslateOpts): Promise<TranslateResult> {
  const g = o.g ?? (globalThis as TranslatorGlobals);
  if (!g.Translator) return { ok: false, error: 'sin-ia' };
  try {
    let from = o.from;
    if (from === 'auto') {
      const found = (await detectLanguage(text, g, o.allowDownload ? o.onDownload : undefined).catch(() => null)) ?? o.fallbackFrom;
      if (!found) return { ok: false, error: 'detectar' };
      from = found;
    }
    if (from === o.to) return { ok: false, error: 'mismo' };
    const pair = { sourceLanguage: from, targetLanguage: o.to };
    const a = await g.Translator.availability(pair);
    if (a === 'unavailable') return { ok: false, error: 'par' };
    if (a !== 'available' && !o.allowDownload) return { ok: false, error: 'descargar' };
    const t = await g.Translator.create({ ...pair, ...monitorOf(o.onDownload) });
    // Otros idiomas del mismo texto: solo si Chrome ya los tiene, sin bajar uno por cada respuesta.
    const others = new Map<string, Awaited<ReturnType<NonNullable<TranslatorGlobals['Translator']>['create']>> | null>();
    const other = async (lang: string) => {
      if (!others.has(lang)) {
        const p = { sourceLanguage: lang, targetLanguage: o.to };
        const ready = (await g.Translator!.availability(p).catch(() => 'unavailable')) === 'available';
        others.set(lang, ready ? await g.Translator!.create(p).catch(() => null) : null);
      }
      return others.get(lang)!;
    };
    try {
      const pieces = splitChunks(text, o.max ?? 1500);
      const bodies: string[] = [];
      for (let i = 0; i < pieces.length; i++) {
        if (o.signal?.aborted) return { ok: false, error: 'cancelado' };
        const p = pieces[i]!;
        let same = !p.body.trim() || !!o.keep?.(p.body);
        let using = t;
        if (!same && o.mixed) {
          const lang = await detectLanguage(p.body, g).catch(() => null);
          same = lang === o.to;
          if (lang && !same && lang !== from) using = (await other(lang)) ?? t;
        }
        bodies.push(same ? p.body : await using.translate(p.body));
        o.onProgress?.(i + 1, pieces.length, joinPieces(pieces.slice(0, i + 1), bodies));
      }
      return { ok: true, text: joinPieces(pieces, bodies), from };
    } finally {
      t.destroy();
      for (const x of others.values()) x?.destroy();
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    // Chrome dice «Model not available» cuando el modelo del idioma no está bajado (o no se puede bajar).
    if (/not available|not supported/i.test(detail)) return { ok: false, error: o.allowDownload ? 'par' : 'descargar', detail };
    return { ok: false, error: 'fallo', detail };
  }
}
