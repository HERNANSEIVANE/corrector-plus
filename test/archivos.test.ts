// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { decodeText, docToText, joinPdfLines, pdfSafe, readFile, rtfToText } from '../src/archivos';

const file = (name: string, bytes: Uint8Array | string) => ({
  name,
  arrayBuffer: async () => {
    const b = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  },
});
const opts = { pdfWorker: '' };

describe('abrir archivos', () => {
  it('texto en UTF-8 o en la codificación vieja de Windows', () => {
    expect(decodeText(new TextEncoder().encode('Acción ñandú'))).toBe('Acción ñandú');
    expect(decodeText(new Uint8Array([0x41, 0x63, 0x63, 0x69, 0xf3, 0x6e]))).toBe('Acción');
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x68, 0x6f, 0x6c, 0x61]))).toBe('hola');
  });

  it('RTF: saca el formato y resuelve tildes', () => {
    const rtf = String.raw`{\rtf1\ansi{\fonttbl{\f0 Arial;}}{\colortbl;\red0\green0\blue0;}\f0\fs24 Hola \'e1rbol\par Segundo \b p\u225?rrafo\b0\par}`;
    expect(rtfToText(rtf)).toBe('Hola árbol\nSegundo párrafo');
  });

  it('Word viejo (.doc): rescata el texto legible', () => {
    const text = 'Este es el contenido del documento de Word con tildes: acción y camión.';
    const utf16 = new Uint8Array([...new Uint8Array(200).fill(1), ...new Uint8Array(new Uint16Array([...text].map((c) => c.charCodeAt(0))).buffer), ...new Uint8Array(200).fill(2)]);
    expect(docToText(utf16)).toBe(text);
  });

  it('PDF: rearma los párrafos cortados por el ancho de la página', () => {
    expect(joinPdfLines(['El juez levantó el secreto fiscal y', 'bancario sobre el director. Después', 'delegó la investi-', 'gación.', '', 'Otro párrafo.'])).toBe(
      'El juez levantó el secreto fiscal y bancario sobre el director. Después delegó la investigación.\n\nOtro párrafo.',
    );
  });

  it('lee .txt, .md y .html por extensión', async () => {
    expect((await readFile(file('nota.txt', 'Hola\n\n\n\nchau  '), opts)).text).toBe('Hola\n\nchau');
    expect((await readFile(file('a.md', '# Título'), opts)).text).toBe('# Título');
    const html = '<html><body><nav>menú</nav><article><p>Texto principal de la nota guardada.</p></article></body></html>';
    expect((await readFile(file('nota.html', html), opts)).text).toBe('Texto principal de la nota guardada.');
  });
});

describe('exportar a PDF', () => {
  it('deja tildes, ñ y signos del español; cambia lo que la fuente no tiene', () => {
    expect(pdfSafe('¿Qué tal? «Ñandú» — “sí” …')).toBe('¿Qué tal? «Ñandú» — “sí” …');
    expect(pdfSafe('Hola 你好 ✓')).toBe('Hola ?? ?');
  });
});
