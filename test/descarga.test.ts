import { describe, expect, it, vi } from 'vitest';
import { createDownloader, waitReady, type AiReady } from '../src/descarga';
import { rewrite, type AIGlobals } from '../src/ia';

function fakeChrome(create?: () => Promise<unknown>) {
  let state = 'downloadable';
  let finish!: () => void;
  let progress!: (loaded: number) => void;
  const make = vi.fn((o?: { monitor?(m: EventTarget): void }) => {
    if (create) return create();
    state = 'downloading';
    const m = new EventTarget();
    o?.monitor?.(m);
    progress = (loaded) => m.dispatchEvent(Object.assign(new Event('downloadprogress'), { loaded }));
    return new Promise((done) => (finish = () => ((state = 'available'), done({ destroy() {} }))));
  });
  const g = { LanguageModel: { availability: async () => state, create: make } } as unknown as AIGlobals;
  return { g, make, finish: () => finish(), progress: (n: number) => progress(n) };
}

describe('la IA de Chrome se baja sola', () => {
  it('empieza al pedirla, informa el avance y no arranca dos descargas', async () => {
    const f = fakeChrome();
    const ready = createDownloader(f.g, 5);
    expect(await ready(f.g)).toEqual({ state: 'bajando', pct: 0 });
    f.progress(0.42);
    expect(await ready(f.g)).toEqual({ state: 'bajando', pct: 42 });
    expect(f.make).toHaveBeenCalledTimes(1);
    f.finish();
    expect(await ready(f.g)).toEqual({ state: 'lista' });
  });

  it('con una IA local lista, no baja nada', async () => {
    const f = fakeChrome();
    const local = { LanguageModel: { availability: async () => 'available' } } as unknown as AIGlobals;
    expect(await createDownloader(f.g, 5)(local)).toEqual({ state: 'lista' });
    expect(f.make).not.toHaveBeenCalled();
  });

  it('si Chrome la rechaza, lo dice y se puede volver a probar', async () => {
    const f = fakeChrome(() => Promise.reject(new Error('Requires a user gesture')));
    const ready = createDownloader(f.g, 5);
    expect(await ready(f.g)).toEqual({ state: 'fallo', detail: 'Requires a user gesture' });
    await ready(f.g);
    expect(f.make).toHaveBeenCalledTimes(2);
  });

  it('sin IA en el navegador, no espera', async () => {
    expect(await createDownloader({}, 5)({})).toEqual({ state: 'sin-ia' });
  });

  it('la tarjeta espera mostrando el avance y sigue sola', async () => {
    const steps: AiReady[] = [{ state: 'bajando', pct: 10 }, { state: 'bajando', pct: 100 }, { state: 'lista' }];
    const seen: string[] = [];
    expect(await waitReady(async () => steps.shift(), (t) => seen.push(t), () => true, 1)).toBe('');
    expect(seen[0]).toContain('10%');
    expect(seen[1]).toContain('preparando');
    expect(await waitReady(async () => ({ state: 'fallo', detail: 'Requires a user gesture' }), () => undefined, () => true, 1)).toContain('tocá el botón de nuevo');
  });

  it('si el modelo ya está, no pide bajarlo aunque el idioma declarado figure pendiente', async () => {
    const g = { LanguageModel: { availability: async (o?: object) => (o ? 'downloadable' : 'available'), create: async () => ({ prompt: async () => 'Hola, ¿qué tal?', destroy() {} }) } } as unknown as AIGlobals;
    expect(await rewrite('hola que tal', 'formal', 'es', g)).toEqual({ ok: true, text: 'Hola, ¿qué tal?' });
  });
});
