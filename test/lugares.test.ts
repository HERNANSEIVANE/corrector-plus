import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { capSuggestions } from '../src/check';
import { createEngine } from '../src/engine';
import { findRules } from '../src/reglas';

const e = createEngine(readFileSync(join(import.meta.dirname, '../dict/es_AR.aff'), 'utf8'), readFileSync(join(import.meta.dirname, '../dict/es_AR.dic'), 'utf8'));
const lugar = (t: string) => findRules(t).filter((g) => g.rule === 'MAYUSCULA_LUGAR').map((g) => [g.word, g.suggestions?.[0]]);

describe('mayúscula en países, provincias y ciudades', () => {
  it('marca el lugar en minúscula después de su preposición', () => {
    expect(lugar('Vivo en argentina.')).toEqual([['argentina', 'Argentina']]);
    expect(lugar('Fui a buenos aires ayer.')).toEqual([['buenos aires', 'Buenos Aires']]);
    expect(lugar('Viajo a mar del plata.')).toEqual([['mar del plata', 'Mar del Plata']]);
    expect(lugar('Soy de córdoba.')).toEqual([['córdoba', 'Córdoba']]);
    expect(lugar('En chile hace frío.')).toEqual([['chile', 'Chile']]);
    expect(lugar('Vivo en rosario.')).toEqual([['rosario', 'Rosario']]);
  });

  it('no marca la palabra común', () => {
    expect(lugar('La economía argentina crece.')).toEqual([]);
    expect(lugar('El rosario de mi abuela.')).toEqual([]);
    expect(lugar('Le puse chile a la comida.')).toEqual([]);
    expect(lugar('Vivo en Argentina.')).toEqual([]);
  });

  it('el lugar mal escrito después de «en» sugiere con mayúscula', () => {
    const [r] = e.check('Vivo en argnetina hace años.');
    expect(capSuggestions(r!, e.suggest(r!.word))[0]).toBe('Argentina');
    const [adj] = e.check('La economía argnetina crece.');
    expect(capSuggestions(adj!, e.suggest(adj!.word))[0]).toBe('argentina');
  });
});
