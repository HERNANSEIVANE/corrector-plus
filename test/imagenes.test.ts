// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { readPost } from '../src/hilos';
import { describeImage, imagesIn, lineOf, ocrText, readImages, sized, visionModel, withoutImages } from '../src/imagenes';
import { startTools } from '../src/herramientas';

const A = 'https://pbs.twimg.com/media/AAA?format=jpg&name=small';
const B = 'https://pbs.twimg.com/media/BBB?format=webp&name=small';
const mark = (u: string) => `[Imagen sin leer: ${u}]`;
const line = (text: string, confidence = 95) => ({ text, confidence });

describe('imágenes de un hilo', () => {
  it('la publicación marca las que no tienen descripción, y usa el título de los links', () => {
    document.body.innerHTML = `<article><a href="/ana"><div dir="auto">Ana</div></a><a href="/ana/status/5">23 dic</a><div dir="auto" lang="en">Hola</div><img alt="Imagen" src="${A.replace('&', '&amp;')}"><img alt="Una nota" src="https://pbs.twimg.com/card_img/1/x?format=png"><img alt="Miniatura de vídeo" src="https://pbs.twimg.com/amplify_video_thumb/1/img/x"></article>`;
    expect(readPost(document.querySelector('article')!)?.text).toBe(`Hola\n${mark(A)}\n[Link: Una nota]`);
  });

  it('copia lo que se lee con seguridad, une las oraciones cortadas y descarta el ruido', () => {
    expect(ocrText([line('OSON <> ES', 40), line('Check a change to the CLI by running the'), line('built CLI and trying to break it.'), line('1. Build: bun run build')])).toBe('Check a change to the CLI by running the built CLI and trying to break it.\n1. Build: bun run build');
    expect(ocrText([line('Y.'), line('foto', 90)])).toBe('');
  });

  it('saca los íconos mal leídos y separa las columnas', () => {
    const w = (text: string, x0: number, x1: number, confidence = 95) => ({ text, confidence, bbox: { x0, x1, y0: 0, y1: 20 } });
    expect(lineOf([w('©', 0, 10, 30), w('Small', 20, 60), w('changes', 66, 120), w('7692710', 200, 260), w('>', 400, 410)])).toEqual({ text: 'Small changes | 7692710', confidence: 95 });
  });

  it('el texto se copia; sin texto se describe; lo que no se pudo queda dicho', async () => {
    const describe_ = vi.fn(async (u: string) => (u.includes('BBB') ? 'Un perro\nen la playa.' : null));
    const C = A.replace('AAA', 'CCC');
    const res = await readImages([mark(A), mark(B), mark(C)].join('\n'), { ocr: async (u) => (u.includes('AAA') ? [line('Runs on Cloud Local Other machines')] : []), describe: describe_ });
    expect(res).toEqual({ text: '[Texto de la imagen: Runs on Cloud Local Other machines]\n[Imagen: Un perro en la playa.]\n[Imagen sin leer]', read: 2, missed: 1 });
    expect(describe_).toHaveBeenCalledWith(sized(B, 'medium'));
    expect(sized(B, 'large')).toBe('https://pbs.twimg.com/media/BBB?format=jpg&name=large');
    expect(imagesIn(mark(A))).toBe(1);
    expect(withoutImages(`Hola ${mark(A)}`)).toBe('Hola [Imagen]');
  });

  it('elige un modelo que vea imágenes: el elegido, Gemma u otro', () => {
    const m = [{ name: 'qwen2.5:7b-instruct', capabilities: ['completion'] }, { name: 'qwen2.5vl:7b', capabilities: ['vision'] }, { name: 'gemma3:4b', capabilities: ['vision'] }];
    expect(visionModel(m, 'qwen2.5:7b-instruct')).toBe('gemma3:4b');
    expect(visionModel(m, 'qwen2.5vl:7b')).toBe('qwen2.5vl:7b');
    expect(visionModel(m.slice(0, 1), '')).toBeNull();
  });

  it('sin una IA que vea imágenes no inventa nada', async () => {
    const f = vi.fn(async (u: string) => {
      if (u.includes('11434')) throw new Error('cerrado');
      return { ok: true, blob: async () => new Blob(['x']) };
    });
    expect(await describeImage(A, 'es', { engine: 'chrome', model: '' }, {}, undefined, f as never)).toBeNull();
  });
});

describe('en «Traducir y revisar»', () => {
  const start = async (imagenes?: boolean) => {
    document.body.replaceChildren();
    const readImage = vi.fn(async () => [line('Hello from the cloud image text')]);
    const g = { LanguageModel: undefined, Translator: { availability: async () => 'available', create: async () => ({ translate: async (t: string) => `<${t}>`, destroy() {} }) }, LanguageDetector: { availability: async () => 'available', create: async () => ({ detect: async () => [{ detectedLanguage: 'en', confidence: 0.9 }], destroy() {} }) } };
    const text = `Hilo de @ana\n\nhttps://x.com/ana/status/5\n\n@ana\n\nHello.\n${mark(A)}`;
    await startTools(document, {
      storage: { get: async (k) => (k === 'herramienta' ? { herramienta: { texto: text, modo: 'traducir', link: 'https://x.com/ana/status/5', aviso: { texto: 'Leí 1 publicación del autor.' }, opciones: { imagenes }, ejecutar: true } } : {}), set: async () => {} },
      invented: async () => [], fetchPage: async () => 'sin-permiso', copy: async () => {}, readFile: async () => ({ text: '', name: '' }), exportPdf: async () => {}, check: async () => [], suggest: async () => [], readImage, g: g as never,
    });
    await vi.waitFor(() => expect(document.querySelector('#estado')!.textContent).toMatch(/Traducido/), 3000);
    return { readImage, out: document.querySelector<HTMLTextAreaElement>('#salida')!.value, count: document.querySelector('#contador')!.textContent };
  };
  it('el texto de la imagen entra en la traducción y se cuenta', async () => {
    const { out, count } = await start();
    expect(out).toContain('Hello from the cloud image text');
    expect(count).toContain('Imágenes leídas: 1.');
  });
  it('destildado, no se leen', async () => {
    const { readImage, out } = await start(false);
    expect(readImage).not.toHaveBeenCalled();
    expect(out).toContain('[Imagen]');
  });
});
