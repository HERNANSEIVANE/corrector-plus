import { describe, expect, it } from 'vitest';
import { applyLevel, atSentenceStart, findRules } from '../src/reglas';
import type { Range } from '../src/check';

const hits = (t: string) => findRules(t).map((r) => [r.rule, r.word, r.suggestions[0]]);
const first = (t: string) => findRules(t)[0];

describe('reglas de gramática', () => {
  it.each([
    ['Voy haber si viene', 'HABER_SI', 'haber', 'a ver'],
    ['Puede a ver problemas', 'DEBE_A_VER', 'a ver', 'haber'],
    ['Nunca e sido feliz', 'E_PARTICIPIO', 'e', 'he'],
    ['Ya lo he echo', 'E_ECHO', 'he echo', 'he hecho'],
    ['Lo e echo ayer', 'E_ECHO', 'e echo', 'he hecho'],
    ['Ya lo has echo', 'ECHO_HECHO', 'echo', 'hecho'],
    ['Ojalá que no haiga lío', 'HAIGA', 'haiga', 'haya'],
    ['Habían muchas personas', 'HABER_IMPERSONAL', 'Habían', 'había'],
    ['Pienso de que está bien', 'DEQUEISMO', 'de que', 'que'],
    ['Me di cuenta que no', 'QUEISMO', 'que', 'de que'],
    ['¿Que hacés?', 'INTERROGATIVO_SIN_TILDE', 'Que', 'qué'],
    ['¿Por que no viniste?', 'INTERROGATIVO_SIN_TILDE', 'Por que', 'por qué'],
    ['¡Que lindo día!', 'EXCLAMATIVO_SIN_TILDE', 'Que', 'qué'],
    ['Es para mi.', 'MI_PRONOMBRE', 'mi', 'mí'],
    ['Se lo di a el.', 'EL_PRONOMBRE', 'el', 'él'],
    ['La casa de el vecino', 'DE_EL', 'de el', 'del'],
    ['No se si voy', 'SE_SABER', 'se', 'sé'],
    ['No sé que hacer', 'QUE_INDIRECTO', 'que hacer', 'qué hacer'],
    ['No entiendo que hablar Gianfranco, si el sindicato acordó', 'QUE_INDIRECTO_VERBO', 'que hablar', 'qué hablás'],
    ['Aveces pasa', 'JUNTAS_SEPARADAS', 'Aveces', 'a veces'],
    ['Tal ves mañana', 'VEZ', 'ves', 'vez'],
    ['Por hay anda', 'POR_HAY', 'hay', 'ahí'],
    ['Quiero mas café', 'MAS_CANTIDAD', 'mas', 'más'],
    ['Es muy mejor así', 'MUY_MEJOR', 'muy mejor', 'mucho mejor'],
    ['Lo dije y y me fui', 'PALABRA_REPETIDA', 'y y', 'y'],
    ['Hola , qué tal', 'ESPACIO_ANTES_DE_SIGNO', ' ,', ','],
    ['Hola,qué tal', 'FALTA_ESPACIO_COMA', ',', ', '],
    ['Llegué. después me fui', 'MAYUSCULA_INICIO', 'después', 'Después'],
    ['Hola  amigo', 'ESPACIOS_DOBLES', '  ', ' '],
    ['Vamos a subir arriba', 'REDUNDANCIA', 'subir arriba', 'subir'],
    ['Yo iva a ir', 'IVA_IBA', 'iva', 'iba'],
  ])('%s → %s', (text, rule, word, fix) => {
    const r = first(text);
    expect(r, text).toBeDefined();
    expect([r!.rule, r!.word, r!.suggestions[0]]).toEqual([rule, word, fix]);
    expect(r!.message.length).toBeGreaterThan(5);
  });

  it.each([
    'Voy a ver si viene',
    'Puede haber problemas',
    'Ya lo he hecho',
    'Había muchas personas',
    'Pienso que está bien',
    'Me di cuenta de que no',
    '¿Qué hacés?',
    'Es para mí.',
    'Se lo di a él.',
    'La casa del vecino',
    'Viajamos a El Salvador',
    'No sé si voy',
    'No se puede',
    'A veces pasa',
    '¿La ves?',
    'No hay nada',
    'Mi casa es linda',
    'Es caro, mas no imposible',
    'No no, está bien',
    'Hola, qué tal',
    'Pagué 3,50 pesos',
    'Visitá www.ejemplo.com.ar hoy',
    'Lo vi en la pág. siguiente',
    'Te lo digo porque sé',
    'No lo hizo él sino ella',
    'Pagamos el IVA a fin de mes',
    'Y bueno... vamos',
    'No sé qué hacer',
    'No entiendo que hablar sea tan difícil',
    'Entiendo que hablar cuesta',
    'No tengo que hablar con nadie',
  ])('no marca: %s', (text) => {
    expect(hits(text)).toEqual([]);
  });
});

describe('mayúscula al empezar y nivel de corrección', () => {
  const caps = (t: string) => findRules(t).filter((r) => r.rule === 'MAYUSCULA_INICIO').map((r) => `${r.word}→${r.suggestions[0]}`);
  it('al principio del texto, de un párrafo o después de un punto', () => {
    expect(caps('hola. que tal\nbien, gracias')).toEqual(['hola→Hola', 'que→Que', 'bien→Bien']);
    expect(caps('  ahi voy')).toEqual(['ahi→Ahi']);
  });
  it('no marca links, emails, «iPhone» ni lo que va después de una abreviatura', () => {
    expect(caps('www.google.com es el sitio')).toEqual([]);
    expect(caps('juan@acme.com me escribió')).toEqual([]);
    expect(caps('iPhone nuevo')).toEqual([]);
    expect(caps('Vino el Dr. pérez')).toEqual([]);
  });
  it('la palabra mal escrita al empezar sugiere con mayúscula, también en suave', () => {
    expect(atSentenceStart('ahi', 0)).toBe(true);
    expect(atSentenceStart('Hola.\n  ahi', 8)).toBe(true);
    expect(atSentenceStart('Hola. ahi', 6)).toBe(true);
    expect(atSentenceStart('Hola ahi', 5)).toBe(false);
    expect(atSentenceStart('etc. ahi', 5)).toBe(false);
    const ranges: Range[] = [
      { word: 'ahi', start: 0, end: 3, cap: true, suggestions: ['Ahí', 'Ah'] },
      ...findRules('hola  que tal'),
    ];
    expect(applyLevel(ranges, 'estricto')).toBe(ranges);
    const soft = applyLevel(ranges, 'suave');
    expect(soft.map((r) => r.rule ?? r.word)).toEqual(['ahi', 'MAYUSCULA_INICIO']);
    expect(soft[0]!.suggestions).toEqual(['Ahí', 'Ah']);
    expect(applyLevel(findRules('el parque es azul. el auto rojo.'), 'suave').map((r) => r.suggestions)).toEqual([['El'], ['El']]);
  });
  it('un texto larguísimo de espacios no se traba', () => {
    const t0 = performance.now();
    findRules('cmo' + ' '.repeat(50_000) + 'x');
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});

describe('«cientos de»', () => {
  it('cantidad indefinida va en plural', () => {
    expect(hits('Estoy viendo ciento de tweets llorando.')).toEqual([['CIENTOS_DE', 'ciento', 'cientos']]);
    expect(hits('Ciento de personas vinieron.')).toEqual([['CIENTOS_DE', 'Ciento', 'Cientos']]);
  });
  it('porcentajes y el ciento como unidad están bien', () => {
    expect(hits('El diez por ciento de los votos.')).toEqual([]);
    expect(hits('El ciento de huevos sale caro.')).toEqual([]);
    expect(hits('Cientos de tweets.')).toEqual([]);
  });
});
