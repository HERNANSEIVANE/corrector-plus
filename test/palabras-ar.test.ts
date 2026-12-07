import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { createEngine } from '../src/engine';
const e = createEngine(readFileSync(join(import.meta.dirname, '../dict/es_AR.aff'), 'utf8'), readFileSync(join(import.meta.dirname, '../dict/es_AR.dic'), 'utf8'));
const marca = (w: string) => e.check(`Hola ${w} hola.`).some((r) => r.start === 5);
test('palabras argentinas comunes no se marcan', () => {
  for (const w of ['relevamiento', 'relevamientos', 'agendá', 'agendamos', 'reagende', 'tercerización', 'monotributo', 'laburo', 'mipymes', 'gerenciales', 'jubilatorios', 'referenciar', 'referenciado', 'referenciá'])
    expect(marca(w), w).toBe(false);
});
test('«relevamento» sugiere «relevamiento»', () => {
  expect(e.suggest('relevamento')).toContain('relevamiento');
});
test('las sugerencias no se repiten', async () => {
  const { capSuggestions } = await import('../src/check');
  expect(capSuggestions({}, ['referencia', 'referencia', 'referencias'])).toEqual(['referencia', 'referencias']);
  expect(capSuggestions({ cap: true }, ['casa', 'Casa'])).toEqual(['Casa']);
});
