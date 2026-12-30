import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEngine, type SpellEngine } from '../src/engine';
import { conDiptongo, formasCorrectas, irregular } from '../src/irregulares';

// Reglas y formas tomadas de los libros de gramática que pasó Hernán (30/12/2026).
let engine: SpellEngine;
beforeAll(() => {
  const dict = (f: string) => readFileSync(join(import.meta.dirname, '../dict', f), 'utf8');
  engine = createEngine(dict('es_AR.aff'), dict('es_AR.dic'));
}, 30_000);
const marks = (t: string) => engine.check(t).map((r) => `${r.word}→${(r.suggestions ?? engine.suggest(r.word))[0]}`);

describe('verbos irregulares («Conjugar es fácil»)', () => {
  it.each(Object.entries({
    andé: 'anduve', andaron: 'anduvieron', conducieron: 'condujeron', trayeron: 'trajeron', produció: 'produjo', satisfació: 'satisfizo', cabió: 'cupo', hació: 'hizo',
    mantenió: 'mantuvo', intervenieron: 'intervinieron', teneré: 'tendré', haceríamos: 'haríamos', abrido: 'abierto', escribida: 'escrita', rompidos: 'rotos', desenvolvido: 'desenvuelto', preveyó: 'previó',
    maldició: 'maldijo', andastes: 'anduviste',
  }))('%s → %s', (mal, bien) => {
    expect(irregular(mal)[0]).toBe(bien);
    expect(marks(`Ayer ${mal} eso.`)).toEqual([`${mal}→${bien}`]);
  });
  it('con diptongo, y las que cambian de letra', () => {
    expect(['apreto', 'solda', 'forza', 'frego', 'cozo', 'almorzo', 'colgue', 'oles', 'erra'].map((w) => conDiptongo(w)[0])).toEqual(['aprieto', 'suelda', 'fuerza', 'friego', 'cuezo', 'almuerzo', 'cuelgue', 'hueles', undefined]);
    expect(engine.suggest('Conducieron')[0]).toBe('Condujeron');
    expect(engine.suggest('sofases')[0]).toBe('sofás');
  });
  it('todo lo que propone existe en el diccionario, y ninguna forma correcta figura como error', () => {
    const forms = ['anduve', 'tuvo', 'vinieron', 'puse', 'hizo', 'dijeron', 'tradujo', 'trajeron', 'quiso', 'pudo', 'supo', 'cupo', 'andamos', 'bendecido', 'hicimos', 'sentimos'];
    expect(forms.flatMap((w) => irregular(w))).toEqual([]);
    expect(irregular('describido')).toEqual(['descrito']);
    expect(formasCorrectas().filter((w) => engine.check(w).some((r) => !r.kind || r.kind === 'spell'))).toEqual([]);
  });
});

describe('gramática de los libros', () => {
  it.each([
    ['Me se cayó el plato.', 'Me se→Se me'],
    ['Esto es para yo.', 'yo→mí'],
    ['Le dije a los chicos que vinieran.', 'Le→Les'],
    ['El perro está detrás mío.', 'mío→de mí'],
    ['Tomé la agua fría.', 'la agua→el agua'],
    ['Este agua es rica.', 'Este agua→Esta agua'],
    ['El agua está frío.', 'frío→fría'],
    ['Fue la primer vez que vino.', 'primer→primera'],
    ['No hay ninguno problema.', 'ninguno→ningún'],
    ['Vinieron treinta y un mujeres.', 'treinta y un→treinta y una'],
    ['En cualquiera momento llega.', 'cualquiera→cualquier'],
    ['Hubieron problemas en la reunión.', 'Hubieron→Hubo'],
    ['Van a haber cambios.', 'Van a haber→Va a haber'],
    ['Hacen dos meses que vine.', 'Hacen→Hace'],
    ['Ayer yo conducí el auto.', 'conducí→conduje'],
    ['Contra más lo miro, menos entiendo.', 'Contra→Cuanto'],
    ['El plan consiste de tres partes.', 'de→en'],
    ['Insisto que vengas.', 'que→en que'],
    ['Me arrepiento que haya pasado.', 'que→de que'],
    ['Hay mucho problemas.', 'mucho problemas→muchos problemas'],
    ['El cliente cuyo empresa cerró.', 'cuyo empresa→cuya empresa'],
  ])('%s', (text, mark) => expect(marks(text)).toEqual([mark]));

  it('no marca lo que está bien', () => {
    const ok = [
      'Se aseguró de que cerraran.', 'A María le gusta ayudar a los demás.', 'Le dije a las diez que viniera.', 'Le pagaron a los treinta días.', 'Lo trató de tú.', 'Es un área grande.',
      'El agua está fría y el área es chica.', 'Todas las aguas bajan.', 'Los que habían dicho eso se fueron.', 'Habían llegado tarde.', 'Cuando hubieron terminado, salieron.', 'Pueden haber salido.',
      'Los que hacen dos horas de cola.', 'Hacen falta dos meses.', 'El primer día y la primera vez.', 'Ninguno vino.', 'Cualquiera puede.', 'Consiste de hecho en eso.', 'La arma y la desarma.',
      'Entre más de diez personas lo levantaron.', 'Me gusta mucho.', 'Un amigo mío está cerca.', 'Yo traduje el texto.', 'Dijo que sí.', 'Unos ven problemas y otros oportunidades.', 'Les dije a mis hermanos.',
    ];
    expect(ok.flatMap((t) => marks(t).map((m) => `${t} ${m}`))).toEqual([]);
  });
});
