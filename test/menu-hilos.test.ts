import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// El clic derecho sobre un hilo de X siempre tiene que abrir «Traducir y revisar», pase lo que pase.
type Any = (...a: any[]) => any;
let click: Any = () => {};
let reply: (id: number, m: { type: string }) => unknown = () => null;
const saved: Record<string, any> = {};
const menus: Array<{ id: string; title: string }> = [];
const created: string[] = [];
const ev = { addListener: () => {} };
const LINK = 'https://x.com/autor/status/100';
const TEXT = `Hilo de @autor\n\n${LINK}\n\n@autor\n\nHola`;

beforeAll(async () => {
  vi.stubGlobal('chrome', {
    runtime: { getURL: (p: string) => p, sendMessage: async () => ({}), onMessage: ev, onInstalled: { addListener: (cb: Any) => cb({}) }, onStartup: ev, getContexts: async () => [] },
    offscreen: { createDocument: async () => {} },
    alarms: { create: () => {}, onAlarm: ev },
    action: { onClicked: ev },
    contextMenus: { removeAll: async () => {}, create: (m: { id: string; title: string }) => menus.push(m), onClicked: { addListener: (cb: Any) => (click = cb) } },
    storage: { local: { get: async () => ({}), set: async (o: object) => void Object.assign(saved, o), remove: async () => {} }, onChanged: ev },
    tabs: {
      create: async ({ url }: { url: string }) => (created.push(url), { id: 50 }),
      remove: async () => {},
      sendMessage: async (id: number, m: { type: string }) => reply(id, m),
    },
  });
  await import('../src/background');
  await new Promise((r) => setTimeout(r, 30));
});
beforeEach(() => {
  delete saved.herramienta;
  created.length = 0;
});
const run = async (menuItemId: string, pageUrl: string) => {
  created.length = 0;
  click({ menuItemId, pageUrl, frameId: 0 }, { id: 1 });
  await vi.waitFor(() => expect(created.at(-1)).toMatch(/^herramientas/), { timeout: 3000 });
  return saved.herramienta;
};

describe('clic derecho en X', () => {
  it('«Resumir» está en el menú general y en el de hilos', () => {
    expect(menus.map((m) => m.id)).toEqual(expect.arrayContaining(['cp-resumir', 'cp-hilo-resumir', 'cp-hilo-resumir-resp']));
  });

  it('con el hilo abierto lo lee ahí y lo manda a Resumir', async () => {
    reply = () => ({ text: TEXT, posts: 1, replies: 0 });
    expect(await run('cp-hilo-resumir', LINK)).toMatchObject({ texto: TEXT, modo: 'resumir', link: LINK, ejecutar: true });
    expect(created).toEqual(['herramientas.html#resumir']);
  });

  it.each([
    ['no contesta', () => { throw new Error('sin conexión'); }],
    ['está ocupada', () => ({ busy: true })],
    ['no encuentra la publicación', () => ({ error: 'sin publicación' })],
  ])('si la página %s, lo lee en una pestaña nueva y lo manda igual', async (_n, bad) => {
    reply = (id) => (id === 1 ? (bad as Any)() : { text: TEXT, posts: 1, replies: 0 });
    expect((await run('cp-hilo-resumir-resp', LINK)).texto).toBe(TEXT);
    expect(created[0]).toBe(LINK);
  });

  it('si no se puede leer de ninguna forma, manda el link con las opciones', async () => {
    reply = () => ({ error: 'sin publicación' });
    expect(await run('cp-hilo-resumir-resp', LINK)).toMatchObject({ texto: LINK, modo: 'resumir', opciones: { hilo: 'respuestas' }, aviso: { error: true } });
    expect(saved.herramienta.ejecutar).toBeUndefined();
  });

  it('en el inicio, «Resumir con Corrector Plus» manda la publicación donde se hizo clic', async () => {
    reply = (_id, m) => (m.type === 'publicacion' ? { url: LINK } : null);
    expect(await run('cp-resumir', 'https://x.com/home')).toMatchObject({ texto: LINK, modo: 'resumir', ejecutar: true });
    expect(await run('cp-traducir', 'https://x.com/home')).toMatchObject({ modo: 'traducir', ejecutar: true });
    expect(await run('cp-parafrasear', 'https://x.com/home')).toMatchObject({ modo: 'parafrasear', ejecutar: false });
  });
});
