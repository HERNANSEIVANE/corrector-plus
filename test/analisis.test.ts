import { describe, expect, it } from 'vitest';
import { checkSense, locate, parseJson, rephrase, type PromptGlobals } from '../src/analisis';

// IA de mentira: devuelve `reply` y guarda lo que se le pidió.
const fakeAi = (reply: string | ((user: string) => string), avail = 'available') => {
  const seen: Array<{ system: string; user: string; o?: object }> = [];
  const g: PromptGlobals = {
    LanguageModel: {
      availability: async () => avail as 'available',
      create: async (o?: object) => {
        const system = ((o as { initialPrompts?: Array<{ content: string }> })?.initialPrompts ?? [])[0]?.content ?? '';
        return {
          prompt: async (user: string, po?: object) => {
            seen.push({ system, user, o: po });
            return typeof reply === 'function' ? reply(user) : reply;
          },
          destroy() {},
        };
      },
    },
  };
  return { g, seen };
};

describe('leer lo que responde la IA', () => {
  it('JSON suelto, con ```json o con texto alrededor', () => {
    expect(parseJson('{"a":1}')).toEqual({ a: 1 });
    expect(parseJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseJson('Acá va: {"a":1} listo')).toEqual({ a: 1 });
  });
  it('ubica el fragmento aunque cambien mayúsculas, espacios o comillas', () => {
    const t = 'Le dije  a Juan que su hermano «vino» tarde.';
    expect(locate(t, 'a juan que su hermano vino')).toEqual({ start: 9, end: t.indexOf('vino') + 4 });
    expect(locate(t, 'algo que no está')).toBeNull();
  });
});

describe('revisar el sentido', () => {
  const text = 'Juan le dijo a Pedro que su auto estaba roto. Por lo tanto, mañana llueve.';
  it('devuelve los puntos con su lugar en el texto y pide JSON', async () => {
    const { g, seen } = fakeAi(JSON.stringify({ problemas: [
      { fragmento: 'su auto', problema: 'No se sabe si el auto es de Juan o de Pedro.', reemplazo: 'el auto de Pedro' },
      { fragmento: 'Por lo tanto', problema: 'Que llueva no se sigue de lo anterior.', reemplazo: '' },
    ] }));
    const res = await checkSense(g, text);
    expect(res.ok && res.value.map((p) => [p.fragment, p.replacement, text.slice(p.start, p.end)])).toEqual([
      ['su auto', 'el auto de Pedro', 'su auto'],
      ['Por lo tanto', '', 'Por lo tanto'],
    ]);
    expect(seen[0]!.o).toHaveProperty('responseConstraint');
  });
  it('descarta lo que la IA cita y no está en el texto', async () => {
    const { g } = fakeAi(JSON.stringify({ problemas: [{ fragmento: 'la casa verde', problema: 'Inventado.', reemplazo: 'x' }] }));
    expect(await checkSense(g, text)).toEqual({ ok: true, value: [] });
  });
  it('sin IA o con una respuesta que no se lee, lo dice', async () => {
    expect(await checkSense({}, text)).toEqual({ ok: false, error: 'sin-ia' });
    expect(await checkSense(fakeAi('no sé').g, text)).toEqual({ ok: false, error: 'formato' });
    expect(await checkSense(fakeAi('{}', 'downloadable').g, text)).toEqual({ ok: false, error: 'descargar' });
  });
});

describe('reformular', () => {
  it('tres versiones; descarta las que inventan palabras', async () => {
    const { g } = fakeAi(JSON.stringify({ versiones: ['Mañana te paso el informe.', 'El informe te lo mando mañana.', 'Mañana te envío el infome.'] }));
    const res = await rephrase(g, 'Te mando el informe mañana.', 'es', (out) => (out.includes('infome') ? ['infome'] : []));
    expect(res).toEqual({ ok: true, value: ['Mañana te paso el informe.', 'El informe te lo mando mañana.'], dropped: 1 });
  });
  it('no cuenta como versión la que repite el texto', async () => {
    const { g } = fakeAi(JSON.stringify({ versiones: ['Te mando el informe mañana.', 'Mañana te paso el informe.'] }));
    const res = await rephrase(g, 'Te mando el informe mañana.', 'es', () => []);
    expect(res.ok && res.value).toEqual(['Mañana te paso el informe.']);
  });
});
