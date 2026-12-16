// Casos que salieron de medir el corrector sobre notas de diarios argentinos.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { decodeModel } from '../src/bigram';
import { createEngine } from '../src/engine';

const read = (f: string) => readFileSync(join(import.meta.dirname, '..', f));
const e = createEngine(read('dict/es_AR.aff').toString(), read('dict/es_AR.dic').toString());
const b = gunzipSync(read('model/contexto.bin.gz'));
e.setModel(decodeModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
const marks = (t: string) => e.check(t).map((r) => r.word);

describe('tildes que se escapaban', () => {
  it.each([
    ['Creditos @DanannOficial', 'Creditos'], ['Los debitos del mes', 'debitos'], ['Un brazo robotico nuevo', 'robotico'],
    ['Subió el precio del petroleo', 'petroleo'], ['Pagó cien dolares', 'dolares'], ['El gol se agoto rápido', 'agoto'],
    ['Pidió la prorroga del plazo', 'prorroga'], ['Vino con Tomas Galván', 'Tomas'], ['Viajó a America Latina', 'America'],
    ['Las obras aun no empezaron', 'aun'], ['Nadie sabe donde están', 'donde'], ['Explicó como funciona el sistema', 'como'],
  ])('%s', (text, word) => expect(marks(text)).toContain(word));
  it('«Creditos» sugiere «Créditos»', () => expect(e.suggest('Creditos')[0]).toBe('Créditos'));
});

describe('texto correcto que se marcaba', () => {
  it.each([
    'Según Boca, el "Canalla" ganó el partido', 'El máximo tribunal de EE.UU. revisará el caso', 'El hospital Petrona V. de Cordero abrió',
    'Tenía un revólver calibre .32 en la mano', 'El proyecto Taca Taca está en Salta', 'Se inclinó por que siguieran hablando',
    'Hizo un moño para el árbol', 'Entrá a argentina.gob.ar para el trámite',
    'Se crio en las calles del barrio', 'Se lo dejo a mi amigo', 'El mileísmo ganó en la ticketera', 'Un cafecito y un camioncito',
  ])('%s', (text) => expect(marks(text)).toEqual([]));
  it('«Bank of America» no pide «América»', () => expect(e.check('Trabajó con Bank of America durante años').some((r) => r.rule === 'NOMBRE_SIN_TILDE')).toBe(false));
});
