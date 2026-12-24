// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { startOptions, type Area } from '../src/options';

const area = (initial: Record<string, unknown>): Area & { data: Record<string, unknown> } => {
  const a = {
    data: structuredClone(initial),
    get: async (k: string) => ({ [k]: structuredClone(a.data[k]) }),
    set: async (items: Record<string, unknown>) => { Object.assign(a.data, structuredClone(items)); },
  };
  return a;
};
const tick = () => new Promise((r) => setTimeout(r, 0));
const texts = (sel: string) => [...document.querySelectorAll(`${sel} li .texto`)].map((e) => e.textContent);
const status = () => document.querySelector('[role="status"]')!.textContent;
const learned = { fixes: { 'que pazo': 'pasó', '<s> ola': 'hola' }, accepted: ['el pazo'], typos: {}, bigrams: {} };

let store: ReturnType<typeof area>;
let deps: { confirm: Mock<(msg: string) => boolean>; download: Mock<(name: string, json: string) => void> };
beforeEach(async () => {
  document.body.innerHTML = '';
  store = area({ userWords: ['sats', 'Árbol', 'bitcoin'], learned });
  deps = { confirm: vi.fn(() => true), download: vi.fn(() => {}) };
  await startOptions(document, store, deps);
});

describe('página de opciones', () => {
  it('muestra mis palabras ordenadas y lo aprendido legible', () => {
    expect(texts('#palabras')).toEqual(['Árbol', 'bitcoin', 'sats']);
    expect(texts('#correcciones')).toEqual(['inicio de oración ola → hola', 'que pazo → pasó']);
    expect(document.querySelector('#aceptados')).toBeNull();
  });

  it('el filtro achica la lista mientras escribís', () => {
    const f = document.querySelector<HTMLInputElement>('#filtro')!;
    f.value = 'arb';
    f.dispatchEvent(new Event('input', { bubbles: true }));
    expect(texts('#palabras')).toEqual(['Árbol']);
  });

  it('borrar una palabra la saca de la lista y del almacenamiento', async () => {
    document.querySelector<HTMLButtonElement>('#palabras button[aria-label="Borrar «sats»"]')!.click();
    await tick();
    expect(texts('#palabras')).toEqual(['Árbol', 'bitcoin']);
    expect(store.data.userWords).toEqual(['Árbol', 'bitcoin']);
  });

  it('borrar una corrección escribe lo aprendido', async () => {
    document.querySelector<HTMLButtonElement>('#correcciones button[aria-label="Borrar «que pazo → pasó»"]')!.click();
    await tick();
    expect(store.data.learned).toEqual({ fixes: { '<s> ola': 'hola' }, accepted: ['el pazo'], typos: {}, bigrams: {} });
    expect(texts('#correcciones')).toEqual(['inicio de oración ola → hola']);
  });

  it('agregar a mano: suma una palabra válida y avisa si no vale', async () => {
    const input = document.querySelector<HTMLInputElement>('#nueva')!;
    const form = input.form!;
    input.value = ' nodo ';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await tick();
    expect(store.data.userWords).toEqual(['sats', 'Árbol', 'bitcoin', 'nodo']);
    expect(input.value).toBe('');
    input.value = 'no vale';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await tick();
    expect(status()).toMatch(/no se agregó/i);
    expect(store.data.userWords).toHaveLength(4);
  });

  const importFile = async (content: string) => {
    const input = document.querySelector<HTMLInputElement>('#importar')!;
    Object.defineProperty(input, 'files', { configurable: true, value: [new File([content], 'x.json')] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await tick();
    await tick();
  };

  it('importar combina con lo que hay', async () => {
    await importFile(JSON.stringify({ version: 1, userWords: ['nodo', 'sats'], learned: { fixes: { 'la caza': 'casa' }, accepted: [] } }));
    expect(store.data.userWords).toEqual(['sats', 'Árbol', 'bitcoin', 'nodo']);
    expect((store.data.learned as typeof learned).fixes).toEqual({ ...learned.fixes, 'la caza': 'casa' });
    expect(texts('#palabras')).toContain('nodo');
    expect(status()).toMatch(/importad/i);
  });

  it('importar basura muestra un error visible y no toca nada', async () => {
    const before = structuredClone(store.data);
    await importFile('esto no es json');
    expect(status()).toMatch(/no se pudo importar/i);
    await importFile(JSON.stringify({ userWords: ['no vale'] }));
    expect(status()).toMatch(/palabra no válida/i);
    expect(store.data).toEqual(before);
  });

  it('exportar descarga {version, userWords, learned}', () => {
    document.querySelector<HTMLButtonElement>('#exportar')!.click();
    const [name, json] = deps.download.mock.calls[0];
    expect(name).toMatch(/\.json$/);
    expect(JSON.parse(json)).toEqual({ version: 2, userWords: ['Árbol', 'bitcoin', 'sats'], learned });
  });

  it('borrar todo pide confirmación; si cancelás no toca nada', async () => {
    deps.confirm.mockReturnValueOnce(false);
    document.querySelector<HTMLButtonElement>('#borrar-todo')!.click();
    await tick();
    expect(store.data.userWords).toHaveLength(3);
    document.querySelector<HTMLButtonElement>('#borrar-todo')!.click();
    await tick();
    expect(deps.confirm).toHaveBeenCalledTimes(2);
    expect(store.data).toEqual({ userWords: [], learned: { fixes: {}, accepted: [], typos: {}, bigrams: {} } });
    expect(texts('#palabras')).toEqual([]);
  });

  it('importar un archivo viejo no rompe; uno nuevo suma typo y bigramas', async () => {
    await importFile(JSON.stringify({ version: 1, userWords: [], learned: { fixes: {}, accepted: [] } }));
    expect(status()).toMatch(/importad/i);
    await importFile(JSON.stringify({
      version: 1,
      userWords: [],
      learned: { fixes: {}, accepted: [], typos: { cmo: { 'cómo': 2 } }, bigrams: { 'hola mundo': 3 } },
    }));
    const l = store.data.learned as { typos: Record<string, Record<string, number>>; bigrams: Record<string, number> };
    expect(l.typos).toEqual({ cmo: { 'cómo': 2 } });
    expect(l.bigrams).toEqual({ 'hola mundo': 3 });
  });

  it('muestra cuántos typo y bigramas hay y permite borrarlos por sección', async () => {
    document.body.innerHTML = '';
    store = area({
      userWords: [],
      learned: { fixes: {}, accepted: [], typos: { cmo: { 'cómo': 2 }, tenes: { tenés: 1 } }, bigrams: { 'hola mundo': 3 } },
    });
    await startOptions(document, store, deps);
    expect(document.querySelector('#typos')!.textContent).toMatch(/2/);
    expect(document.querySelector('#bigramas')!.textContent).toMatch(/1/);
    document.querySelector<HTMLButtonElement>('#borrar-typos')!.click();
    await tick();
    expect((store.data.learned as { typos: object; bigrams: object }).typos).toEqual({});
    expect((store.data.learned as { typos: object; bigrams: object }).bigrams).toEqual({ 'hola mundo': 3 });
    expect(document.querySelector('#typos')!.textContent).toMatch(/0/);
    document.querySelector<HTMLButtonElement>('#borrar-bigramas')!.click();
    await tick();
    expect((store.data.learned as { typos: object; bigrams: object }).bigrams).toEqual({});
  });

  it('el mensaje de importación menciona typo y bigramas', async () => {
    await importFile(JSON.stringify({
      version: 2,
      userWords: [],
      learned: { fixes: {}, accepted: [], typos: { cmo: { 'cómo': 2 } }, bigrams: { 'hola mundo': 3 } },
    }));
    expect(status()).toMatch(/typo/i);
    expect(status()).toMatch(/bigrama/i);
  });
});

describe('editar una palabra de mi diccionario', () => {
  it('se cambia ahí mismo y se guarda; no acepta inválidas ni repetidas', async () => {
    const store: Record<string, unknown> = { userWords: ['Fierilo', 'sats'] };
    const area = { get: async (k: string) => ({ [k]: store[k] }), set: async (o: Record<string, unknown>) => void Object.assign(store, o) };
    document.body.innerHTML = '';
    await startOptions(document, area, { confirm: () => true, download: () => {} });
    const li = () => [...document.querySelectorAll('#palabras li')].find((l) => l.textContent?.includes('Fierilo'))!;
    (li().querySelector('.editar') as HTMLButtonElement).click();
    const input = document.querySelector<HTMLInputElement>('#palabras .edicion')!;
    input.value = 'sats';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await new Promise((r) => setTimeout(r, 5));
    expect(document.querySelector('.estado')!.textContent).toContain('ya está');
    input.value = 'Fierillo';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await new Promise((r) => setTimeout(r, 5));
    expect(store.userWords).toEqual(['Fierillo', 'sats']);
    expect(document.querySelector('#palabras h2')!.textContent).toBe('Mi diccionario (2 palabras)');
  });
});

describe('mi diccionario con muchas palabras', () => {
  it('muestra de a 10, pasa de página y busca', async () => {
    const many = Array.from({ length: 45 }, (_, i) => `palabra${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`);
    const store: Record<string, unknown> = { userWords: many };
    const area = { get: async (k: string) => ({ [k]: store[k] }), set: async (o: Record<string, unknown>) => void Object.assign(store, o) };
    document.body.innerHTML = '';
    await startOptions(document, area, { confirm: () => true, download: () => {} });
    const items = () => document.querySelectorAll('#palabras ul li').length;
    expect(items()).toBe(10);
    expect(document.querySelector('#pagina')!.textContent).toContain('1–10 de 45');
    for (let i = 0; i < 4; i++) (document.querySelector('#siguiente') as HTMLButtonElement).click();
    expect(items()).toBe(5);
    expect((document.querySelector('#siguiente') as HTMLButtonElement).disabled).toBe(true);
    const f = document.querySelector<HTMLInputElement>('#filtro')!;
    f.value = 'palabraab';
    f.dispatchEvent(new Event('input'));
    expect(items()).toBe(1);
    expect((document.querySelector('.paginas') as HTMLElement).hidden).toBe(true);
    f.value = 'zzz';
    f.dispatchEvent(new Event('input'));
    expect(document.querySelector('#palabras ul')!.textContent).toContain('No hay palabras con «zzz»');
  });
});

describe('borrar varias palabras a la vez', () => {
  it('se marcan (también todas las de la página), se confirma y se borran juntas', async () => {
    const many = Array.from({ length: 15 }, (_, i) => `palabra${String.fromCharCode(97 + i)}`);
    const store: Record<string, unknown> = { userWords: many };
    const area = { get: async (k: string) => ({ [k]: store[k] }), set: async (o: Record<string, unknown>) => void Object.assign(store, o) };
    const confirm = vi.fn(() => true);
    document.body.innerHTML = '';
    await startOptions(document, area, { confirm, download: () => {} });
    const del = () => document.querySelector<HTMLButtonElement>('#borrar-seleccionadas')!;
    expect(del().disabled).toBe(true);
    const all = document.querySelector<HTMLInputElement>('#todas')!;
    all.checked = true;
    all.dispatchEvent(new Event('change'));
    expect(del().textContent).toBe('Borrar seleccionadas (10)');
    (document.querySelector('#siguiente') as HTMLButtonElement).click();
    const box = document.querySelector<HTMLInputElement>('#palabras li .marca')!;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    expect(del().textContent).toBe('Borrar seleccionadas (11)');
    del().click();
    await new Promise((r) => setTimeout(r, 5));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('¿Borrar 11 palabras'));
    expect(store.userWords).toEqual(['palabral', 'palabram', 'palabran', 'palabrao']);
    expect(document.querySelector('.estado')!.textContent).toBe('Borradas 11 palabras.');
  });
});

describe('aprendido por contexto: buscar, editar y borrar varias', () => {
  const q = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

  it('el buscador achica la lista de correcciones', () => {
    const f = q<HTMLInputElement>('#correcciones .filtro');
    f.value = 'pazo';
    f.dispatchEvent(new Event('input', { bubbles: true }));
    expect(texts('#correcciones')).toEqual(['que pazo → pasó']);
  });

  it('editar una corrección cambia la palabra que se ofrece', async () => {
    q<HTMLButtonElement>('#correcciones button[aria-label="Editar «que pazo → pasó»"]').click();
    const input = q<HTMLInputElement>('#correcciones .edicion');
    expect(input.value).toBe('pasó');
    input.value = 'paso';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await tick();
    expect((store.data.learned as { fixes: Record<string, string> }).fixes['que pazo']).toBe('paso');
    expect(texts('#correcciones')).toContain('que pazo → paso');
  });

  it('seleccionar todas y borrar las seleccionadas, con confirmación', async () => {
    const all = q<HTMLInputElement>('#correcciones .todas');
    all.checked = true;
    all.dispatchEvent(new Event('change'));
    const del = q<HTMLButtonElement>('#correcciones .borrar-seleccionadas');
    expect(del.textContent).toBe('Borrar seleccionadas (2)');
    del.click();
    await tick();
    expect(deps.confirm).toHaveBeenCalledWith(expect.stringContaining('¿Borrar 2 correcciones?'));
    expect((store.data.learned as { fixes: object }).fixes).toEqual({});
    expect(texts('#correcciones')).toEqual([]);
  });
});

describe('sitios donde no usar el corrector o las plantillas', () => {
  const sel = (site: string) => document.querySelector<HTMLSelectElement>(`#sitios select[aria-label="Qué no usar en ${site}"]`)!;
  it('empieza vacía; se agrega con lo que no se usa, se cambia y se borra', async () => {
    expect(texts('#sitios')).toEqual([]);
    const scbaInput = document.querySelector<HTMLInputElement>('#sitios .sitio-nuevo')!;
    scbaInput.value = 'notificaciones.scba.gov.ar';
    document.querySelector<HTMLButtonElement>('#sitios .agregar-sitio')!.click();
    await tick();
    expect(sel('notificaciones.scba.gov.ar').value).toBe('ambos');
    const input = document.querySelector<HTMLInputElement>('#sitios .sitio-nuevo')!;
    input.value = 'https://www.ejemplo.com/editor?id=3';
    document.querySelector<HTMLSelectElement>('#sitios .sitio-modo-nuevo')!.value = 'plantillas';
    document.querySelector<HTMLButtonElement>('#sitios .agregar-sitio')!.click();
    await tick();
    expect(texts('#sitios')).toEqual(['ejemplo.com', 'notificaciones.scba.gov.ar']);
    expect(store.data.sitiosApagados).toEqual(['notificaciones.scba.gov.ar']);
    expect(store.data.plantillasSitiosApagados).toEqual(['ejemplo.com', 'notificaciones.scba.gov.ar']);
    const scba = sel('notificaciones.scba.gov.ar');
    scba.value = 'corrector';
    scba.dispatchEvent(new Event('change'));
    await tick();
    expect(store.data.plantillasSitiosApagados).toEqual(['ejemplo.com']);
    expect(store.data.sitiosApagados).toEqual(['notificaciones.scba.gov.ar']);
    document.querySelector<HTMLButtonElement>('#sitios button[aria-label="Borrar «notificaciones.scba.gov.ar»"]')!.click();
    await tick();
    expect(store.data.sitiosApagados).toEqual([]);
    expect(texts('#sitios')).toEqual(['ejemplo.com']);
  });
});

describe('motor de IA', () => {
  const qwenDeps = (models: string[], granted = true) => ({ ...deps, ollama: { grant: vi.fn(async () => granted), models: vi.fn(async () => models) } });

  it('arranca con la IA de Chrome y sin selector de modelo', () => {
    expect(document.querySelector<HTMLSelectElement>('#ia-motor')!.value).toBe('chrome');
    expect(document.querySelector<HTMLSelectElement>('#ia-modelo')!.hidden).toBe(true);
  });

  it('elegir Qwen pide permiso, lista los modelos y guarda el Qwen más grande', async () => {
    document.body.innerHTML = '';
    const d = qwenDeps(['llama3:8b', 'qwen2.5:7b-instruct', 'qwen2.5:14b-instruct']);
    await startOptions(document, store, d);
    const engine = document.querySelector<HTMLSelectElement>('#ia-motor')!;
    engine.value = 'qwen';
    engine.dispatchEvent(new Event('change'));
    for (let i = 0; i < 5; i++) await tick();
    expect(d.ollama.grant).toHaveBeenCalled();
    expect(store.data.motorIA).toBe('qwen');
    expect(store.data.modeloQwen).toBe('qwen2.5:14b-instruct');
    const model = document.querySelector<HTMLSelectElement>('#ia-modelo')!;
    expect(model.hidden).toBe(false);
    expect([...model.options].map((o) => o.value)).toEqual(['qwen2.5:14b-instruct', 'qwen2.5:7b-instruct', 'llama3:8b']);
    model.value = 'qwen2.5:7b-instruct';
    model.dispatchEvent(new Event('change'));
    for (let i = 0; i < 5; i++) await tick();
    expect(store.data.modeloQwen).toBe('qwen2.5:7b-instruct');
  });

  it('elegir Gemma muestra solo los Gemma; volver a Qwen no los mezcla', async () => {
    document.body.innerHTML = '';
    await startOptions(document, store, qwenDeps(['gemma3:12b', 'qwen2.5:7b-instruct', 'gemma3:4b']));
    const engine = document.querySelector<HTMLSelectElement>('#ia-motor')!;
    const options = () => [...document.querySelector<HTMLSelectElement>('#ia-modelo')!.options].map((o) => o.value);
    const choose = async (v: string) => {
      engine.value = v;
      engine.dispatchEvent(new Event('change'));
      for (let i = 0; i < 5; i++) await tick();
    };
    await choose('gemma');
    expect([store.data.motorIA, store.data.modeloQwen]).toEqual(['gemma', 'gemma3:4b']);
    expect(options()).toEqual(['gemma3:4b', 'gemma3:12b']);
    await choose('qwen');
    expect([store.data.motorIA, store.data.modeloQwen]).toEqual(['qwen', 'qwen2.5:7b-instruct']);
    expect(options()).toEqual(['qwen2.5:7b-instruct']);
  });

  it('Gemma elegido y sin instalar: se instala con un clic y queda en uso', async () => {
    document.body.innerHTML = '';
    store.data.motorIA = 'gemma';
    const have = ['qwen2.5:7b-instruct'];
    const d = qwenDeps(have);
    const pull = vi.fn(async (m: string, p: (n: number) => void) => {
      p(40);
      expect(document.querySelector('#ia-qwen-estado')!.textContent).toMatch(/40%/);
      have.push(m);
    });
    await startOptions(document, store, { ...d, ollama: { ...d.ollama, pull } });
    for (let i = 0; i < 5; i++) await tick();
    const btn = document.querySelector<HTMLButtonElement>('#ia-instalar')!;
    expect(btn.hidden).toBe(false);
    expect(btn.textContent).toMatch(/gemma3:4b.*3,4 GB/);
    btn.click();
    for (let i = 0; i < 8; i++) await tick();
    expect(pull).toHaveBeenCalledTimes(1);
    expect(store.data.modeloQwen).toBe('gemma3:4b');
    expect(btn.hidden).toBe(true);
    expect(document.querySelector('#ia-qwen-estado')!.textContent).toMatch(/Usando gemma3:4b/);
  });

  it('sin permiso se queda con la IA de Chrome', async () => {
    document.body.innerHTML = '';
    await startOptions(document, store, qwenDeps(['qwen2.5:7b-instruct'], false));
    const engine = document.querySelector<HTMLSelectElement>('#ia-motor')!;
    engine.value = 'qwen';
    engine.dispatchEvent(new Event('change'));
    for (let i = 0; i < 5; i++) await tick();
    expect(store.data.motorIA).toBeUndefined();
    expect(engine.value).toBe('chrome');
  });

  it('sin Ollama lo avisa', async () => {
    document.body.innerHTML = '';
    store.data.motorIA = 'qwen';
    await startOptions(document, store, qwenDeps([]));
    for (let i = 0; i < 5; i++) await tick();
    expect(document.querySelector('#ia-qwen-estado')!.textContent).toMatch(/No encuentro Ollama/);
    expect(document.querySelector<HTMLElement>('#ia-falta-ollama')!.hidden).toBe(false);
    expect(document.querySelector<HTMLElement>('#ia-instalar')!.hidden).toBe(true);
  });
});
