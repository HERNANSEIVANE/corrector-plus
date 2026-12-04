// Abrir archivos (PDF, Word, texto) y exportar el resultado a PDF, todo dentro del navegador.
import { extractReadable } from './textos';

export const ACCEPT = '.pdf,.docx,.doc,.txt,.md,.rtf,.html,.htm,.csv,.odt';
export type Loaded = { text: string; name: string };
export type FileLike = { name: string; arrayBuffer(): Promise<ArrayBuffer> };

// Texto plano: UTF-8 si es válido; si no, la codificación de Windows (archivos viejos con tildes).
export function decodeText(bytes: Uint8Array): string {
  const body = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? bytes.subarray(3) : bytes;
  if (body[0] === 0xff && body[1] === 0xfe) return new TextDecoder('utf-16le').decode(body.subarray(2));
  if (body[0] === 0xfe && body[1] === 0xff) return new TextDecoder('utf-16be').decode(body.subarray(2));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(body);
  } catch {
    return new TextDecoder('windows-1252').decode(body);
  }
}

// RTF: saca las órdenes de formato y deja el texto, con \'xx y \uNNNN resueltos.
export function rtfToText(rtf: string): string {
  let out = '';
  let depth = 0;
  const skipAt: number[] = [];
  let i = 0;
  const skipping = () => skipAt.length > 0 && depth >= skipAt[skipAt.length - 1]!;
  while (i < rtf.length) {
    const c = rtf[i]!;
    if (c === '{') {
      depth++;
      i++;
      // Grupos que no son texto: fuentes, colores, estilos, imágenes, metadatos.
      if (/^\\\*|^\\(?:fonttbl|colortbl|stylesheet|info|pict|header|footer|listtable|listoverridetable|rsidtbl|generator|themedata|colorschememapping|datastore|latentstyles)\b/.test(rtf.slice(i, i + 24))) skipAt.push(depth);
      continue;
    }
    if (c === '}') {
      if (skipAt.length && skipAt[skipAt.length - 1] === depth) skipAt.pop();
      depth--;
      i++;
      continue;
    }
    if (c === '\\') {
      const hex = /^\\'([0-9a-f]{2})/i.exec(rtf.slice(i, i + 4));
      if (hex) {
        if (!skipping()) out += new TextDecoder('windows-1252').decode(new Uint8Array([parseInt(hex[1]!, 16)]));
        i += 4;
        continue;
      }
      const word = /^\\([a-z]+)(-?\d+)? ?/i.exec(rtf.slice(i, i + 40));
      if (word) {
        i += word[0].length;
        if (skipping()) continue;
        const [, name, arg] = word;
        if (name === 'par' || name === 'line' || name === 'sect') out += '\n';
        else if (name === 'tab') out += '\t';
        else if (name === 'u' && arg) {
          out += String.fromCharCode(Number(arg) < 0 ? Number(arg) + 65536 : Number(arg));
          if (rtf[i] === '?') i++;
        }
        continue;
      }
      // \\ \{ \} y otros símbolos sueltos.
      if (!skipping() && '\\{}'.includes(rtf[i + 1] ?? '')) out += rtf[i + 1];
      i += 2;
      continue;
    }
    if (c !== '\r' && c !== '\n' && !skipping()) out += c;
    i++;
  }
  return tidy(out);
}

// Word viejo (.doc): no hay formato abierto; se rescatan los tramos legibles (UTF-16 o 8 bits).
export function docToText(bytes: Uint8Array): string {
  // Solo el alfabeto de español, portugués e inglés: así no entra basura binaria leída como letras raras.
  const runs = (s: string) =>
    (s.match(/[A-Za-zÀ-ÿ0-9.,;:¡!¿?()«»"“”'’%$&@/\-–—•  \t\r\n]{20,}/g) ?? []).filter((r) => (r.match(/[A-Za-zÀ-ÿ]/g)?.length ?? 0) > r.length * 0.5);
  const wide = runs(new TextDecoder('utf-16le').decode(bytes.subarray(0, bytes.length - (bytes.length % 2))));
  const narrow = runs(new TextDecoder('windows-1252').decode(bytes));
  const best = wide.join('').length >= narrow.join('').length ? wide : narrow;
  return tidy(best.join('\n').replace(/\r/g, '\n'));
}

const tidy = (s: string) =>
  s
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

// Las líneas de un PDF vienen cortadas a lo ancho de la página: se rearman los párrafos.
export function joinPdfLines(lines: string[]): string {
  const paras: string[] = [];
  let cur = '';
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) {
      if (cur) paras.push(cur);
      cur = '';
      continue;
    }
    if (!cur) cur = line;
    else if (/[a-záéíóúñ]-$/i.test(cur)) cur = cur.slice(0, -1) + line;
    else if (/[.:!?»”"]$/.test(cur) && /^[\p{Lu}•\-–—\d¿¡"«“]/u.test(line)) {
      paras.push(cur);
      cur = line;
    } else cur += ` ${line}`;
  }
  if (cur) paras.push(cur);
  return paras.join('\n\n');
}

type PdfJs = typeof import('pdfjs-dist');
let pdfjs: Promise<PdfJs> | undefined;
function loadPdfJs(workerUrl: string): Promise<PdfJs> {
  return (pdfjs ??= import('pdfjs-dist').then((m) => {
    m.GlobalWorkerOptions.workerSrc = workerUrl;
    return m;
  }));
}

async function pdfToText(bytes: Uint8Array, workerUrl: string): Promise<string> {
  const { getDocument } = await loadPdfJs(workerUrl);
  const task = getDocument({ data: bytes, useSystemFonts: true });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    const lines: string[] = [];
    let line = '';
    let lastY: number | undefined;
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = item.transform[5] as number;
      // Un salto grande entre líneas = párrafo nuevo.
      if (lastY !== undefined && line === '' && Math.abs(lastY - y) > (item.height || 10) * 1.8) lines.push('');
      line += item.str;
      if (item.hasEOL) {
        lines.push(line);
        line = '';
        lastY = y;
      }
    }
    if (line) lines.push(line);
    pages.push(joinPdfLines(lines));
  }
  await task.destroy();
  return pages.filter((p) => p.trim()).join('\n\n');
}

async function odtToText(bytes: Uint8Array): Promise<string> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(bytes);
  const xml = await zip.file('content.xml')?.async('string');
  if (!xml) throw new Error('el archivo .odt no tiene contenido');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const out: string[] = [];
  for (const p of doc.getElementsByTagName('*')) if (p.localName === 'p' || p.localName === 'h') out.push(p.textContent ?? '');
  return tidy(out.join('\n\n'));
}

export async function readFile(file: FileLike, opts: { pdfWorker: string }): Promise<Loaded> {
  const ext = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? '';
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text: string;
  if (ext === 'pdf') text = await pdfToText(bytes, opts.pdfWorker);
  else if (ext === 'docx') {
    const mammoth = (await import('mammoth')).default;
    text = tidy((await mammoth.extractRawText({ arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer })).value);
  } else if (ext === 'doc') text = docToText(bytes);
  else if (ext === 'odt') text = await odtToText(bytes);
  else if (ext === 'rtf') text = rtfToText(decodeText(bytes));
  else if (ext === 'html' || ext === 'htm') text = extractReadable(new DOMParser().parseFromString(decodeText(bytes), 'text/html')).text;
  else text = tidy(decodeText(bytes));
  return { text, name: file.name };
}

// ---- Exportar a PDF ----

// Las fuentes incluidas en PDF cubren el alfabeto latino (Windows-1252): tildes, ñ, ¿¡, «», comillas y rayas.
const CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export function pdfSafe(text: string): string {
  return [...text.normalize('NFC')]
    .map((ch) => {
      const c = ch.codePointAt(0)!;
      if (c === 10 || (c >= 32 && c <= 126) || (c >= 160 && c <= 255) || CP1252_EXTRA.includes(ch)) return ch;
      if (c === 9) return '    ';
      if (ch === '‐' || ch === '‑' || ch === '−') return '-';
      return '?';
    })
    .join('');
}

export async function exportPdf(text: string, opts: { title?: string; fileName: string; save?: (blob: Blob, name: string) => void }): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 56;
  const width = pdf.internal.pageSize.getWidth() - margin * 2;
  const bottom = pdf.internal.pageSize.getHeight() - margin;
  let y = margin;
  const write = (body: string, size: number, style: 'normal' | 'bold', gapAfter: number) => {
    pdf.setFont('helvetica', style);
    pdf.setFontSize(size);
    const lh = size * 1.4;
    for (const line of pdf.splitTextToSize(pdfSafe(body), width) as string[]) {
      if (y + lh > bottom) {
        pdf.addPage();
        y = margin;
      }
      pdf.text(line, margin, y + size);
      y += lh;
    }
    y += gapAfter;
  };
  if (opts.title) write(opts.title, 15, 'bold', 10);
  for (const para of text.replace(/\r/g, '').split(/\n{2,}/)) {
    if (!para.trim()) continue;
    write(para.replace(/\n/g, ' \n').replace(/ \n/g, '\n'), 11, 'normal', 8);
  }
  pdf.setProperties({ title: opts.title ?? opts.fileName, creator: 'Corrector Plus' });
  const blob = pdf.output('blob');
  opts.save?.(blob, opts.fileName);
  return blob;
}

export const downloadBlob = (doc: Document) => (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(doc.createElement('a'), { href: url, download: name });
  doc.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
