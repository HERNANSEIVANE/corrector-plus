// Voces de los diccionarios de argentinismos (src/vocabulario-argentinismos.ts).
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

describe('argentinismos', () => {
  it.each([
    'Se tomó un fernet con la jermu en el bulín', 'Comimos sorrentinos, pastafrola y un vacipán', 'El pichicho se comió las costeletas',
    'Es un mamerto y un farabute', 'Me guitarreó toda la noche', 'Flasheaba con los chupines de corderoy', 'Nació en una familia cipoleña',
    'Tiró la tanza desde el gomón', 'Emprolijá la zinguería', 'Los punguistas bicicletearon la deuda', 'Jugaron al tatetí y al tutifruti',
    'Qué quilombo, qué despelote y qué desconche', 'La lámpara no funca', 'No seas zonzo, ñato',
    'Fueron a un telo', 'Le puso aceto balsámico a la ensalada', 'Ese tipo es un crosta', 'Cobran pari passu',
  ])('%s', (text) => expect(marks(text)).toEqual([]));
});

describe('siguen marcados: son otra palabra mal escrita', () => {
  it.each([
    ['Mañana telo mando', 'telo'], ['Sí, aceto la propuesta', 'aceto'], ['Vino apropósito a verme', 'apropósito'], ['Te mandé un mansaje', 'mansaje'],
    ['Pidió un palto de fideos', 'palto'], ['Se sacó la crosta de la herida', 'crosta'], ['Está tuy bien', 'tuy'], ['De esa mamera no', 'mamera'],
    ['El pais crece', 'pais'], ['Hablé con diego ayer', 'diego'],
  ])('%s', (text, word) => expect(marks(text)).toContain(word));
});
