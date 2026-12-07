import { describe, expect, test } from 'vitest';
import { correctionRanges, createProofreader, diffWords, RULE_IA, splitSentences } from '../src/redaccion';

const none = (_ws: string[]): string[] => [];
const fix = (text: string, corrected: string, invented = none) => correctionRanges({ start: 0, text }, corrected, invented);

describe('splitSentences', () => {
  test('oraciones cerradas y la última solo si es larga', () => {
    const t = 'Hola. Esa fue primer computadora. Encontraste un tesoro. y que';
    expect(splitSentences(t).map((s) => s.text)).toEqual(['Esa fue primer computadora.', 'Encontraste un tesoro.']);
    expect(splitSentences('y que le diga la comisión').map((s) => s.text)).toEqual(['y que le diga la comisión']);
  });
  test('la posición apunta al texto original', () => {
    const t = 'Hola, ¿cómo estás?  Esa fue primer computadora.';
    const s = splitSentences(t).find((x) => x.text.startsWith('Esa'))!;
    expect(t.slice(s.start, s.start + s.text.length)).toBe(s.text);
  });
});

describe('diffWords', () => {
  test('inserción, borrado y cambio', () => {
    expect(diffWords(['esa', 'fue', 'primer'], ['esa', 'fue', 'mi', 'primer'])).toEqual([{ from: 2, to: 2, insert: ['mi'] }]);
    const [d, ...more] = diffWords(['de', 'de', 'la'], ['de', 'la']);
    expect(more).toEqual([]);
    expect(d!.to - d!.from).toBe(1);
    expect(d!.insert).toEqual([]);
    expect(diffWords(['los', 'chicos', 'fue'], ['los', 'chicos', 'fueron'])).toEqual([{ from: 2, to: 3, insert: ['fueron'] }]);
  });
});

describe('correctionRanges', () => {
  test('palabra que falta: «Esa fue primer computadora»', () => {
    const [r, ...rest] = fix('Esa fue primer computadora.', 'Esa fue mi primer computadora.');
    expect(rest).toEqual([]);
    expect(r).toMatchObject({ word: 'primer', start: 8, kind: 'grammar', rule: RULE_IA, suggestions: ['mi primer'] });
    expect(r!.message).toContain('«mi»');
  });
  test('palabra que sobra', () => {
    const [r] = fix('Te lo mando de de nuevo.', 'Te lo mando de nuevo.');
    expect(r).toMatchObject({ word: 'de de', suggestions: ['de'] });
  });
  test('concordancia', () => {
    const [r] = fix('Los chicos fue a la escuela.', 'Los chicos fueron a la escuela.');
    expect(r).toMatchObject({ word: 'fue', suggestions: ['fueron'] });
  });
  test('si está bien, nada', () => {
    expect(fix('Mañana te paso el presupuesto.', 'Mañana te paso el presupuesto.')).toEqual([]);
  });
  test('solo tildes o mayúsculas: nada (lo ven las otras reglas)', () => {
    expect(fix('esa fue mi primer computadora', 'Esa fue mi primer computadora.')).toEqual([]);
    expect(fix('No se si viene.', 'No sé si viene.')).toEqual([]);
  });
  test('si la IA reescribe de más, nada', () => {
    expect(fix('Esa fue primer computadora y la usé mucho.', 'Aquella era mi primera computadora, que utilicé bastante.')).toEqual([]);
  });
  test('si la IA inventa una palabra, nada', () => {
    expect(fix('Esa fue primer computadora.', 'Esa fue mía primer computadora.', (ws: string[]): string[] => ws.filter((w) => w === 'mía'))).toEqual([]);
  });
  test('no pasa el voseo a tú', () => {
    expect(fix('Si tenés tiempo lo vemos.', 'Si tienes tiempo lo vemos.')).toEqual([]);
  });
});

describe('createProofreader', () => {
  const fakeLM = (answers: Record<string, string>, avail = 'available') => {
    let calls = 0;
    const session = {
      prompt: async (t: string) => {
        calls++;
        return answers[t] ?? t;
      },
      clone: async () => session,
      destroy: () => {},
    };
    return { g: { LanguageModel: { availability: async () => avail, create: async () => session } }, calls: () => calls };
  };

  test('marca con posiciones del texto completo y guarda en caché', async () => {
    const lm = fakeLM({ 'Esa fue primer computadora.': 'Esa fue mi primer computadora.' });
    const p = createProofreader(lm.g);
    const text = 'Encontraste un tesoro. Esa fue primer computadora.';
    const [r] = await p.check(text, 'es', none);
    expect(text.slice(r!.start, r!.end)).toBe('primer');
    await p.check(text, 'es', none);
    expect(lm.calls()).toBe(2);
  });

  test('sin IA o sin el modelo descargado, nada', async () => {
    expect(await createProofreader({}).check('Esa fue primer computadora.', 'es', none)).toEqual([]);
    expect(await createProofreader(fakeLM({}, 'downloadable').g).check('Esa fue primer computadora.', 'es', none)).toEqual([]);
  });
});
