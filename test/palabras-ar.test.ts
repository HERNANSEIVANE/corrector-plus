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

test('verbos con prefijo, derivados y verbos del corpus no se marcan', () => {
  for (const w of ['reprogramar', 'reprogramalo', 'reformular', 'renegociar', 'desregular', 'reinterpretar', 'refinanciar',
    'sobrerrepresentación', 'exministro', 'concientizar', 'concientización', 'cuestionamiento', 'empoderamiento',
    'invaluable', 'infaltable', 'disfrutable', 'sorpresivamente', 'precedentemente', 'anímicamente', 'monitorear',
    'posteado', 'postealo', 'viralizó', 'recomendale'])
    expect(marca(w), w).toBe(false);
});

test('los errores de verdad se siguen marcando', () => {
  for (const w of ['practicamente', 'unicamente', 'rapidamente', 'especificamente', 'publicamente', 'increible',
    'economico', 'preveer', 'desicion', 'ocaciones', 'deshechar', 'redimiento', 'contrucción', 'revision', 'reunion',
    'recien', 'transmision', 'comunicacion', 'telefonicamente', 'sólamente'])
    expect(marca(w), w).toBe(true);
});

test('habla de todos los días: «petisa», «pibe», «quilombo», «chamuyar»…', () => {
  for (const w of ['petisa', 'petisos', 'pibe', 'pibes', 'chabones', 'quilombo', 'birra', 'fiaca', 'bondi', 'celu', 'finde',
    'profe', 'palta', 'cheto', 'berreta', 'fachera', 'chamuyar', 'chamuyando', 'psicopatea', 'psicopatean', 'psicopateó', 'psicopateando', 'flasheá', 'escabiamos'])
    expect(marca(w), w).toBe(false);
});
