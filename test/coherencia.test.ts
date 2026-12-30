// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { Range } from '../src/check';
import { checkCoherence, RULE_SENTIDO } from '../src/coherencia';
import { startCorrector } from '../src/controller';
import { errorAt } from '../src/menu';
import { createPainter } from '../src/paint';

const T = 'La reunion es el martes a las diez en la oficina. Los espero a todos el jueves.';
const ai = (problemas: unknown[]) => ({ LanguageModel: { availability: async () => 'available' as const, create: async () => ({ prompt: async () => JSON.stringify({ problemas }), destroy() {} }) } });
const sense = (word: string): Range => ({ word, start: T.indexOf(word), end: T.indexOf(word) + word.length, kind: 'grammar', rule: RULE_SENTIDO, message: 'Se contradice: antes dice martes.', suggestions: [] });
const wait = async (ok: () => unknown) => {
  for (let i = 0; i < 300 && !ok(); i++) await new Promise((r) => setTimeout(r, 20));
};

describe('coherencia', () => {
  it('marca el fragmento con su motivo y descarta lo que no está en el texto o no es de los cuatro tipos', async () => {
    const res = await checkCoherence(ai([
      { tipo: 'contradiccion', fragmento: 'a todos el jueves', motivo: 'Antes dice martes.' },
      { tipo: 'sin_sentido', fragmento: 'esto no está', motivo: 'x' },
      { tipo: 'estilo', fragmento: 'en la oficina', motivo: 'x' },
    ]), T);
    expect(res).toMatchObject({ ok: true, value: [{ word: 'a todos el jueves', rule: RULE_SENTIDO, message: 'Se contradice: Antes dice martes.' }] });
    expect((res as { value: unknown[] }).value).toHaveLength(1);
  });

  it('una falta de ortografía dentro de la frase marcada se sigue viendo y se puede tocar', () => {
    document.body.innerHTML = '<textarea></textarea>';
    const el = document.querySelector('textarea')!;
    el.value = T;
    const s = sense('La reunion es el martes');
    const typo: Range = { word: 'reunion', start: 3, end: 10 };
    createPainter(document).paint(el, [s, typo]);
    const mirror = document.querySelector('.correctorcillo-mirror-inner')!;
    expect(mirror.textContent).toBe(T);
    expect([...mirror.querySelectorAll('span')].map((x) => [x.className, x.textContent])).toEqual([['correctorcillo-sen', 'La '], ['correctorcillo-err', 'reunion'], ['correctorcillo-sen', ' es el martes']]);
    expect(errorAt([s, typo], 5)).toBe(typo);
    expect(errorAt([s, typo], 14)).toBe(s);
    createPainter(document).clear(el);
  });

  it('avisa sola al dejar de escribir, y con el botón contesta aunque esté bien', async () => {
    document.body.innerHTML = '<textarea></textarea>';
    const el = document.querySelector('textarea')!;
    el.value = T;
    let found = [sense('el jueves')];
    const coherence = vi.fn(async (_t: string, _f?: boolean) => ({ ok: true as const, ranges: found }));
    const paint = vi.fn();
    const c = startCorrector(document, { check: async () => [], suggest: async () => [], addWord: async () => {}, fix: async (t) => ({ ok: true, text: t, ai: true }), coherence }, { paint, clear: vi.fn() }, true);
    el.focus();
    el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await wait(() => paint.mock.lastCall?.[1].length);
    expect(coherence).toHaveBeenCalledTimes(1);
    expect(paint.mock.lastCall![1]).toEqual(found);
    found = [];
    document.querySelector<HTMLElement>('.correctorcillo-badge')!.click();
    document.querySelector<HTMLElement>('.correctorcillo-sentido')!.click();
    await wait(() => document.querySelector('[role=menu]')?.textContent?.includes('tiene sentido. ✓'));
    expect(coherence).toHaveBeenLastCalledWith(T, true);
    expect(document.querySelector('[role=menu]')!.textContent).toContain('No encontré incoherencias');
    expect(paint.mock.lastCall![1]).toEqual([]);
    c.stop();
  }, 15_000);
});
