import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { createEngine } from '../src/engine';
import { COMUNES, PROPIOS } from '../src/vocabulario-ar';

const e = createEngine(readFileSync(join(import.meta.dirname, '../dict/es_AR.aff'), 'utf8'), readFileSync(join(import.meta.dirname, '../dict/es_AR.dic'), 'utf8'));
const marca = (w: string) => e.check(`Hola ${w} hola.`).some((r) => r.start === 5 && (!r.kind || r.kind === 'spell'));

test('nombres, lugares y marcas de todos los días no se marcan', () => {
  for (const w of ['Milei', 'Tucumán', 'Israel', 'Colombia', 'Uruguay', 'Bariloche', 'Messi', 'Maradona', 'Kicillof', 'Google', 'WhatsApp',
    'Whatsapp', 'YouTube', 'iPhone', 'MercadoLibre', 'Quilmes', 'Frávega', 'Coca-Cola', 'Netflix', 'Toyota', 'Infobae', 'Conicet'])
    expect(marca(w), w).toBe(false);
});

test('en minúscula, el nombre propio se sigue marcando', () => {
  for (const w of ['milei', 'israel', 'google', 'whatsapp', 'bariloche']) expect(marca(w), w).toBe(true);
});

test('palabras comunes y préstamos de uso diario', () => {
  for (const w of ['video', 'show', 'blog', 'marketing', 'online', 'insumos', 'conurbano', 'empatía', 'femicidio', 'prepaga', 'delivery',
    'heladera', 'kiosco', 'pochoclo', 'sanguche', 'choripán', 'guion', 'tuit', 'googlear', 'tuiteó', 'chateamos', 'jajaja'])
    expect(marca(w), w).toBe(false);
});

test('siglas, solo en mayúsculas', () => {
  for (const w of ['YPF', 'ONU', 'FMI', 'UBA', 'PDF', 'USB', 'XXI']) expect(marca(w), w).toBe(false);
  for (const w of ['ypf', 'onu', 'fmi']) expect(marca(w), w).toBe(true);
});

test('los errores de siempre se siguen marcando', () => {
  for (const w of ['exelente', 'verguenza', 'conciente', 'habia', 'travez', 'desicion', 'tambien', 'neuquen', 'Tucuman', 'Mexico', 'Peron',
    'tenes', 'dias', 'per', 'the', 'ránking', 'basquet'])
    expect(marca(w), w).toBe(true);
});

test('sin repetidas ni formas vacías', () => {
  expect(new Set(PROPIOS).size).toBe(PROPIOS.length);
  expect(new Set(COMUNES).size).toBe(COMUNES.length);
  expect([...PROPIOS, ...COMUNES].every((w) => w.length > 1)).toBe(true);
});
