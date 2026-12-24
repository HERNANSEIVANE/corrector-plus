// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { asUrl, decodeHtml, extractReadable, joinPieces, splitChunks, translateLong, type TranslatorGlobals } from '../src/textos';
import { startTools } from '../src/herramientas';

const LONG = Array.from({ length: 40 }, (_, i) => `Esta es la oración número ${i + 1} del texto largo.`).join(' ');

describe('splitChunks', () => {
  it('unir los tramos devuelve el texto original, con saltos y espacios', () => {
    const text = `  Título\n\nPrimer párrafo.\nSegunda línea.\n\n\n${LONG}\n\nFin.  \n`;
    const pieces = splitChunks(text, 200);
    expect(joinPieces(pieces, pieces.map((p) => p.body))).toBe(text);
  });

  it('ningún tramo pasa del máximo y los párrafos largos se cortan por oraciones', () => {
    const pieces = splitChunks(LONG, 200);
    expect(pieces.length).toBeGreaterThan(5);
    for (const p of pieces) {
      expect(p.body.length).toBeLessThanOrEqual(200);
      expect(p.body).toMatch(/\.$/);
    }
  });

  it('un texto sin puntos más largo que el máximo se corta por espacios', () => {
    const text = Array.from({ length: 300 }, () => 'palabra').join(' ');
    const pieces = splitChunks(text, 100);
    expect(pieces.every((p) => p.body.length <= 100)).toBe(true);
    expect(joinPieces(pieces, pieces.map((p) => p.body))).toBe(text);
  });
});

describe('links y páginas', () => {
  it('reconoce un link solo, no un texto con un link adentro', () => {
    expect(asUrl('  https://ejemplo.com/nota?id=3 ')?.hostname).toBe('ejemplo.com');
    expect(asUrl('mirá https://ejemplo.com')).toBeNull();
    expect(asUrl('ftp://ejemplo.com')).toBeNull();
  });

  it('saca el artículo sin menú, pie, scripts ni publicidad', () => {
    const doc = new DOMParser().parseFromString(
      `<html><head><title>Nota de prueba</title><script>var x = 1</script></head><body>
        <nav><a>Inicio</a><a>Política</a></nav>
        <article><h1>Nota de prueba</h1><p>Este es el primer párrafo de la nota con contenido.</p>
        <div class="ads"><p>Comprá ya este producto increíble hoy mismo.</p></div>
        <ul><li>Un punto</li><li>Otro punto</li></ul><p>Segundo párrafo con más texto del artículo.</p></article>
        <footer><p>Todos los derechos reservados a la empresa editora.</p></footer></body></html>`,
      'text/html',
    );
    const { title, text } = extractReadable(doc);
    expect(title).toBe('Nota de prueba');
    expect(text).toBe('Nota de prueba\n\nEste es el primer párrafo de la nota con contenido.\n\n• Un punto\n\n• Otro punto\n\nSegundo párrafo con más texto del artículo.');
  });

  it('respeta la codificación de la página', () => {
    const latin1 = new Uint8Array([0x63, 0x61, 0x6d, 0x69, 0xf3, 0x6e]); // «camión» en latin1
    expect(decodeHtml(latin1, 'text/html; charset=ISO-8859-1')).toBe('camión');
    expect(decodeHtml(new TextEncoder().encode('camión'), null)).toBe('camión');
  });
});

function fakeTranslator(opts: { avail?: string; lang?: string } = {}) {
  const translate = vi.fn(async (t: string) => `[${t}]`);
  const create = vi.fn(async () => ({ translate, destroy() {} }));
  const g: TranslatorGlobals = {
    Translator: { availability: vi.fn(async () => (opts.avail ?? 'available') as 'available'), create },
    LanguageDetector: {
      availability: async () => 'available',
      create: async () => ({ detect: async () => [{ detectedLanguage: opts.lang ?? 'en', confidence: 0.9 }], destroy() {} }),
    },
  };
  return { g, translate, create };
}

describe('translateLong', () => {
  it('traduce un texto largo por tramos y conserva los saltos de línea', async () => {
    const { g, translate } = fakeTranslator();
    const progress: number[] = [];
    const res = await translateLong('Hello.\n\nWorld.', { from: 'auto', to: 'es', g, onProgress: (d) => progress.push(d) });
    expect(res).toEqual({ ok: true, text: '[Hello.]\n\n[World.]', from: 'en' });
    expect(translate).toHaveBeenCalledTimes(2);
    expect(progress).toEqual([1, 2]);
  });

  it('avisa si el texto ya está en el idioma de destino', async () => {
    const { g } = fakeTranslator({ lang: 'es' });
    expect(await translateLong('Hola', { from: 'auto', to: 'es', g })).toEqual({ ok: false, error: 'mismo' });
  });

  it('sin clic (desde un campo) no baja idiomas: avisa que falta descargarlo', async () => {
    const { g, create } = fakeTranslator({ avail: 'downloadable' });
    expect(await translateLong('Hello', { from: 'en', to: 'es', g })).toEqual({ ok: false, error: 'descargar' });
    expect(create).not.toHaveBeenCalled();
    expect((await translateLong('Hello', { from: 'en', to: 'es', g, allowDownload: true })).ok).toBe(true);
  });

  it('sin la API (Brave) lo dice en claro, y se puede detener a mitad', async () => {
    expect(await translateLong('Hello', { from: 'en', to: 'es', g: {} })).toEqual({ ok: false, error: 'sin-ia' });
    const { g } = fakeTranslator();
    const signal = { aborted: false };
    const res = await translateLong('Uno.\nDos.\nTres.', { from: 'en', to: 'es', g, signal, onProgress: () => (signal.aborted = true) });
    expect(res).toEqual({ ok: false, error: 'cancelado' });
  });
});

describe('página «Traducir y revisar»', () => {
  const tick = () => new Promise((r) => setTimeout(r, 0));
  async function setup(extra: Partial<Parameters<typeof startTools>[1]> = {}, g: object = {}) {
    document.body.replaceChildren();
    const store: Record<string, unknown> = { herramienta: { texto: 'Hello big world.\n\nSecond paragraph here.', modo: 'traducir' } };
    const { g: tg } = fakeTranslator();
    await startTools(document, {
      storage: { get: async (k) => ({ [k]: store[k] }), set: async (i) => void Object.assign(store, i), remove: async (k) => void delete store[k] },
      invented: async () => [],
      fetchPage: async () => 'sin-permiso',
      check: async () => [],
      suggest: async () => [],
      copy: async () => {},
      readFile: async (f) => ({ text: `contenido de ${f.name}`, name: f.name }),
      exportPdf: async () => {},
      g: { ...tg, ...g },
      ...extra,
    });
    return { store, $: <T extends HTMLElement>(s: string) => document.querySelector(s) as T };
  }

  it('carga el texto mandado desde el clic derecho y lo traduce', async () => {
    const { store, $ } = await setup();
    expect($<HTMLTextAreaElement>('#entrada').value).toBe('Hello big world.\n\nSecond paragraph here.');
    expect(store.herramienta).toBeUndefined();
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect($<HTMLTextAreaElement>('#salida').value).toBe('[Hello big world.]\n\n[Second paragraph here.]');
    expect($('#estado').textContent).toContain('Traducido de Inglés (Estados Unidos) a Español (Rioplatense)');
  });

  it('nunca deja traducir al mismo idioma: «a» no ofrece el idioma de «De» y cambia solo', async () => {
    const { $ } = await setup();
    const from = $<HTMLSelectElement>('#de');
    const to = $<HTMLSelectElement>('#a');
    expect(to.value).toBe('es');
    from.value = 'es';
    from.dispatchEvent(new Event('change'));
    expect(to.value).toBe('en');
    expect(Array.from(to.options).find((o) => o.value === 'es')!.disabled).toBe(true);
    $('#invertir').click();
    expect([from.value, to.value]).toEqual(['en', 'es']);
    expect(Array.from(to.options).find((o) => o.value === 'en')!.disabled).toBe(true);
  });

  it('con «Detectar idioma», un texto que ya está en el idioma de destino se traduce a otro', async () => {
    const detector = { availability: async () => 'available', create: async () => ({ detect: async () => [{ detectedLanguage: 'es', confidence: 0.9 }], destroy() {} }) };
    const { $ } = await setup({}, { LanguageDetector: detector });
    $<HTMLTextAreaElement>('#entrada').value = 'Hace dos semanas que estoy programando de nuevo.';
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect($<HTMLSelectElement>('#a').value).toBe('en');
    expect($('#estado').textContent).toContain('Traducido de Español (Rioplatense) a Inglés (Estados Unidos)');
  });

  it('al llevar el resultado a una función con opciones, espera a que se elijan; sin opciones, la ejecuta', async () => {
    const prompt = vi.fn(async () => 'Hola mundo grande.');
    const LanguageModel = { availability: async () => 'available', create: async () => ({ prompt, destroy() {} }) };
    const detector = { availability: async () => 'available', create: async () => ({ detect: async () => [{ detectedLanguage: 'es', confidence: 0.9 }], destroy() {} }) };
    const { $ } = await setup({}, { LanguageModel, LanguageDetector: detector });
    $<HTMLTextAreaElement>('#entrada').value = 'Hola mundo.';
    $('#modo-parafrasear').click();
    expect($('#llevar-parafrasear').hidden).toBe(true);
    $<HTMLTextAreaElement>('#salida').value = 'Hola mundo grande.';
    $('#llevar-traducir').click();
    for (let i = 0; i < 10; i++) await tick();
    expect($<HTMLTextAreaElement>('#entrada').value).toBe('Hola mundo grande.');
    expect($('#modo-traducir').getAttribute('aria-pressed')).toBe('true');
    expect($<HTMLTextAreaElement>('#salida').value).toBe('');
    expect($('#estado').textContent).toBe(`Elegí el idioma y tocá «${$('#ejecutar').textContent}».`);
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect($<HTMLTextAreaElement>('#salida').value).toBe('[Hola mundo grande.]');
    // Parafrasear (tono) y Revisar errores (con o sin IA) también esperan.
    for (const [m, ask] of [['parafrasear', 'Elegí el tono'], ['errores', 'Elegí si querés revisar también con IA']] as const) {
      $<HTMLTextAreaElement>('#salida').value = 'Un texto cualquiera para llevar.';
      $(`#llevar-${m}`).click();
      for (let i = 0; i < 10; i++) await tick();
      expect($('#estado').textContent).toContain(ask);
      expect($<HTMLTextAreaElement>('#salida').value).toBe('');
    }
    expect(prompt).not.toHaveBeenCalled();
    // Reformular no tiene opciones: arranca solo.
    $<HTMLTextAreaElement>('#salida').value = 'Un texto cualquiera para llevar.';
    $('#llevar-reformular').click();
    for (let i = 0; i < 10; i++) await tick();
    expect(prompt).toHaveBeenCalled();
  });

  it('Reformular va por párrafos y une las versiones conservando los saltos', async () => {
    const prompt = vi.fn(async (t: string) => JSON.stringify({ versiones: t.startsWith('Uno') ? ['A1', 'A2', 'A3'] : ['B1', 'B2'] }));
    const { $ } = await setup({}, { LanguageModel: { availability: async () => 'available', create: async () => ({ prompt, destroy() {} }) } });
    $('#modo-reformular').click();
    $<HTMLTextAreaElement>('#entrada').value = 'Título\n\nUno dos tres cuatro cinco seis.\n\nSiete ocho nueve diez once doce.';
    $('#ejecutar').click();
    for (let i = 0; i < 30; i++) await tick();
    expect(prompt).toHaveBeenCalledTimes(2);
    expect([...document.querySelectorAll('#hallazgos .version')].map((e) => e.textContent)).toEqual(['Título\n\nA1\n\nB1', 'Título\n\nA2\n\nB2', 'Título\n\nA3\n\nB2']);
    expect($<HTMLTextAreaElement>('#salida').value).toBe('Título\n\nA1\n\nB1');
  });

  it('Reformular acepta hasta 4500 caracteres, y «Detener» deja de esperar a la IA', async () => {
    const prompt = vi.fn(() => new Promise<string>(() => {}));
    const { $ } = await setup({}, { LanguageModel: { availability: async () => 'available', create: async () => ({ prompt, destroy() {} }) } });
    $('#modo-reformular').click();
    $<HTMLTextAreaElement>('#entrada').value = 'a '.repeat(2300);
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect($('#estado').textContent).toMatch(/hasta 4500 caracteres/);
    expect(prompt).not.toHaveBeenCalled();
    $<HTMLTextAreaElement>('#entrada').value = 'a '.repeat(2200);
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect(prompt).toHaveBeenCalled();
    $('#detener').click();
    await new Promise((r) => setTimeout(r, 300));
    expect($('#estado').textContent).toBe('Reformulación detenida.');
    expect($<HTMLButtonElement>('#ejecutar').disabled).toBe(false);
  });

  it('revisar errores: lista cada error con su corrección y arma el texto corregido', async () => {
    const text = 'Ya arme la herramient.';
    const check = async () => [
      { word: 'arme', start: 3, end: 7, kind: 'grammar' as const, message: 'Lleva tilde.', suggestions: ['armé'] },
      { word: 'herramient', start: 11, end: 21 },
    ];
    const { $ } = await setup({ check, suggest: async (w) => (w === 'herramient' ? ['herramienta', 'herramientas'] : []) });
    $<HTMLTextAreaElement>('#entrada').value = text;
    $('#modo-errores').click();
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect($<HTMLTextAreaElement>('#salida').value).toBe('Ya armé la herramienta.');
    expect($('#hallazgos').textContent).toContain('Lleva tilde.');
    const boxes = document.querySelectorAll<HTMLInputElement>('#hallazgos input[type=checkbox]');
    boxes[0]!.checked = false;
    boxes[0]!.dispatchEvent(new Event('change'));
    expect($<HTMLTextAreaElement>('#salida').value).toBe('Ya arme la herramienta.');
    const pick = document.querySelectorAll<HTMLSelectElement>('#hallazgos select')[1]!;
    pick.value = 'herramientas';
    pick.dispatchEvent(new Event('change'));
    expect($<HTMLTextAreaElement>('#salida').value).toBe('Ya arme la herramientas.');
  });

  it('revisar sentido y reformular usan la IA y dejan elegir qué aplicar', async () => {
    const replies = [
      JSON.stringify({ problemas: [{ fragmento: 'la hice web', problema: 'No queda claro qué se hizo web.', reemplazo: 'la pasé a la web' }] }),
      JSON.stringify({ versiones: ['Ya la llevé a la web y le hice muchos cambios.', 'La pasé a la web y la cambié mucho.'] }),
    ];
    const LanguageModel = { availability: async () => 'available', create: async () => ({ prompt: async () => replies.shift()!, destroy() {} }) };
    const detector = { availability: async () => 'available', create: async () => ({ detect: async () => [{ detectedLanguage: 'es', confidence: 0.9 }], destroy() {} }) };
    const { $ } = await setup({}, { LanguageModel, LanguageDetector: detector });
    $<HTMLTextAreaElement>('#entrada').value = 'La herramienta ya la hice web y le introduje muchos cambios.';
    $('#modo-sentido').click();
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect($('#hallazgos').textContent).toContain('No queda claro qué se hizo web.');
    document.querySelector<HTMLButtonElement>('#hallazgos .aplicar')!.click();
    expect($<HTMLTextAreaElement>('#salida').value).toBe('La herramienta ya la pasé a la web y le introduje muchos cambios.');
    $('#modo-reformular').click();
    $('#ejecutar').click();
    for (let i = 0; i < 10; i++) await tick();
    expect(document.querySelectorAll('#hallazgos li')).toHaveLength(2);
    document.querySelectorAll<HTMLButtonElement>('#hallazgos .aplicar')[1]!.click();
    expect($<HTMLTextAreaElement>('#salida').value).toBe('La pasé a la web y la cambié mucho.');
  });

  it('parafrasea por partes con la IA y deja igual la parte en la que inventa palabras', async () => {
    const prompt = vi.fn(async (t: string) => (t.startsWith('Hello') ? 'Hi there world.' : 'Second buenónimo paragraph.'));
    const LanguageModel = { availability: async () => 'available', create: async () => ({ prompt, destroy() {} }) };
    const { $ } = await setup({ invented: async (t) => (t.includes('buenónimo') ? ['buenónimo'] : []) }, { LanguageModel });
    $('#modo-parafrasear').click();
    $('#ejecutar').click();
    for (let i = 0; i < 20; i++) await tick();
    expect($<HTMLTextAreaElement>('#salida').value).toBe('Hi there world.\n\nSecond paragraph here.');
    expect($('#estado').textContent).toContain('1 parte quedó como estaba');
  });

  it('con un link pide permiso; si no lo dan, lo explica', async () => {
    const { $ } = await setup();
    const input = $<HTMLTextAreaElement>('#entrada');
    input.value = 'https://ejemplo.com/nota';
    input.dispatchEvent(new Event('input'));
    expect($('#traer').hidden).toBe(false);
    $('#traer').click();
    for (let i = 0; i < 5; i++) await tick();
    expect($('#estado').textContent).toContain('Sin permiso');
  });

  it('con permiso trae el texto de la página', async () => {
    const html = '<html><body><article><p>Texto principal de la página que quiero traducir.</p></article></body></html>';
    const { $ } = await setup({ fetchPage: async () => ({ bytes: new TextEncoder().encode(html), contentType: 'text/html; charset=utf-8' }) });
    const input = $<HTMLTextAreaElement>('#entrada');
    input.value = 'https://ejemplo.com/nota';
    input.dispatchEvent(new Event('input'));
    $('#traer').click();
    for (let i = 0; i < 5; i++) await tick();
    expect(input.value).toBe('Texto principal de la página que quiero traducir.');
  });
});

describe('página: archivos y PDF', () => {
  it('abrir un archivo carga su texto y exportar arma el nombre del PDF', async () => {
    document.body.replaceChildren();
    const saved: string[] = [];
    const { g } = fakeTranslator();
    await startTools(document, {
      storage: { get: async () => ({}), set: async () => {} },
      invented: async () => [],
      fetchPage: async () => 'sin-permiso',
      check: async () => [],
      suggest: async () => [],
      copy: async () => {},
      readFile: async (f) => ({ text: 'Hello from the file.', name: f.name }),
      exportPdf: async (_t, name) => void saved.push(name),
      g,
    });
    const input = document.querySelector<HTMLInputElement>('#archivo')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'informe.docx')], configurable: true });
    input.dispatchEvent(new Event('change'));
    for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector<HTMLTextAreaElement>('#entrada')!.value).toBe('Hello from the file.');
    expect(document.querySelector('#estado')!.textContent).toContain('Abierto «informe.docx»: 4 palabras');
    document.querySelector<HTMLButtonElement>('#exportar-pdf')!.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector('#estado')!.textContent).toContain('Todavía no hay resultado');
    document.querySelector<HTMLButtonElement>('#ejecutar')!.click();
    for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
    document.querySelector<HTMLButtonElement>('#exportar-pdf')!.click();
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
    expect(saved).toEqual(['informe-traducido-es.pdf']);
  });
});
