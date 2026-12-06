import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import nspell from 'nspell';
import { describe, expect, it } from 'vitest';
import { createEngine } from '../src/engine';
import { farSuggestions, isDiminutive, isEnclitic } from '../src/encliticos';

const aff = readFileSync(join(import.meta.dirname, '../dict/es_AR.aff'), 'utf8');
const dic = readFileSync(join(import.meta.dirname, '../dict/es_AR.dic'), 'utf8');
const spell = nspell(aff, dic);
const known = (w: string) => spell.correct(w);

describe('verbos con pronombres pegados', () => {
  it('acepta infinitivo y gerundio con pronombres, con la tilde donde va', () => {
    for (const w of ['victimizarse', 'victimizándose', 'dárselo', 'comérselo', 'dándole']) expect(isEnclitic(w, known) || known(w)).toBe(true);
    for (const w of ['victimizárse', 'victimizandose', 'darselo', 'dandole', 'viticimizarse']) expect(isEnclitic(w, known)).toBe(false);
  });
  it('sugiere palabras a dos cambios cuando nspell no encuentra nada', () => {
    const e = createEngine(aff, dic);
    expect(e.suggest('viticimizarse')[0]).toBe('victimizarse');
    expect(farSuggestions('Viticimizar', known)[0]).toBe('Victimizar');
    expect(farSuggestions('xqzwvt', known)).toEqual([]);
  });
});

describe('diminutivos', () => {
  it('acepta el diminutivo si la palabra base existe', () => {
    for (const w of ['grupito', 'cafecito', 'poquito', 'amiguitos', 'camioncito', 'lucecita', 'casita', 'papelito']) expect(isDiminutive(w, known)).toBe(true);
    for (const w of ['xyzito', 'grupitoo']) expect(isDiminutive(w, known)).toBe(false);
  });
  it('no sugiere palabras que empiezan con otra letra', () => {
    expect(farSuggestions('grupitto', known).every((s) => s.startsWith('g'))).toBe(true);
  });
});
