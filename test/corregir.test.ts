import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readModel } from '../src/bigram';
import { parseComas } from '../src/comas';
import { wordsAround } from '../src/context';
import { applySafe, broken, fixAll, fixModels, fixNotice, fixParagraph, highlight, modelLabel, swapped, type FixDeps } from '../src/corregir';
import { createEngine, type SpellEngine } from '../src/engine';
import { correctionRanges } from '../src/redaccion';

const TUIT =
  'Siempre defendí a @lilialemoine y me enfrenté a estos trolls de granja que la atacan. Hay gente al lado de ella, qué es con amigo  de esos, y te doy un ejemplo claro, en un programa de Hola Mandriles, el abogado streamer Sarubbi,  dijo reiteradas veces que Lilia que era una esquizofrénica, varios de los "amigos" de ella estaban ahí y nadie dijo nada.';

let engine: SpellEngine;
beforeAll(async () => {
  engine = createEngine(readFileSync('dict/es_AR.aff', 'utf8'), readFileSync('dict/es_AR.dic', 'utf8'));
  engine.setModel(await readModel(new Blob([readFileSync('model/contexto.bin.gz')]).stream() as ReadableStream<Uint8Array>));
  engine.setComas(parseComas(gunzipSync(readFileSync('model/comas.tsv.gz')).toString()));
}, 30_000);
const rules = (t: string) => engine.check(t).map((r) => r.rule).filter(Boolean);
const spelled = (t: string) => engine.check(t).filter((r) => !r.kind || r.kind === 'spell').map((r) => r.word);

// Una IA de mentira que contesta lo que se le indique, en orden.
const deps = (...answers: string[]) => {
  const prompt = vi.fn(async (_t: string) => answers.shift() ?? '');
  const d: FixDeps = {
    g: { LanguageModel: { availability: async () => 'available', create: async () => ({ prompt, destroy() {} }) } },
    check: (t) => engine.check(t),
    invented: spelled,
  };
  return { d, prompt };
};

describe('el tuit que quedó mal escrito', () => {
  it('«com» delante de «amigo» ofrece «como» primero, no «con»', () => {
    const t = 'Hay gente al lado de ella que es com amigo de esos';
    const at = t.indexOf('com amigo');
    expect(engine.suggest('com', [], undefined, wordsAround(t, at, at + 3))[0]).toBe('como');
    expect(engine.suggest('com', [], undefined, { prev: 'hablé', next: 'ella' })[0]).toBe('con');
  });

  it('las reglas marcan «qué es», «es con amigo» y el «que» de más', () => {
    expect(rules(TUIT)).toEqual(['QUE_RELATIVO', 'ES_CON', 'ESPACIOS_DOBLES', 'ESPACIOS_DOBLES', 'QUE_DE_MAS']);
    expect(applySafe(TUIT, engine.check(TUIT))).toContain('ella, que es como amigo de esos, y te doy');
    expect(applySafe(TUIT, engine.check(TUIT))).toContain('veces que Lilia era una esquizofrénica');
  });

  it('no marcan lo que está bien', () => {
    for (const t of [
      '¿Y la gente, qué es lo que quiere?',
      'No sé de esa persona qué es lo que busca.',
      'Preguntale a ella qué es eso.',
      'Dijo que Lilia, que era su amiga, no vino.',
      'La cena es con amigos de la escuela.',
      'Me contó que Juan es abogado.',
    ]) expect(rules(t), t).toEqual([]);
  });

  it('una oración larga con más de dos errores también se marca con IA', () => {
    const s = 'Ayer la vecina de mi casa me dijo de que los chicos que juega en la plaza de la esquina no quiere volver a su casa temprano porque hace calor';
    const ok = s.replace('dijo de que', 'dijo que').replace('juega', 'juegan').replace('quiere', 'quieren');
    expect(correctionRanges({ start: 0, text: s }, ok, () => []).length).toBe(3);
    // Hasta diez en una oración de cincuenta palabras o más; con once se descarta.
    const long = (bad: number) => Array.from({ length: 60 }, (_, i) => (i % 5 === 0 && i / 5 < bad ? 'mal' : `palabra${i}`)).join(' ');
    const fixed = (bad: number) => long(bad).replace(/mal/g, 'bien');
    expect(correctionRanges({ start: 0, text: long(10) }, fixed(10), () => []).length).toBe(10);
    expect(correctionRanges({ start: 0, text: long(11) }, fixed(11), () => [])).toEqual([]);
  });
});

describe('corregir todo', () => {
  it('la IA recibe el texto con las reglas ya aplicadas, y devuelve un solo párrafo', async () => {
    const { d, prompt } = deps('Hay gente que es como amigo de esos.\n\nTe doy un ejemplo.');
    expect(await fixParagraph('Hay gente, qué es con amigo\u00a0 de esos, te doy un ejemplo.', 'corregir', 'es', d)).toEqual({ ok: true, text: 'Hay gente que es como amigo de esos. Te doy un ejemplo.', ai: true });
    expect(prompt.mock.calls[0]![0]).toBe('Hay gente, que es como amigo de esos, te doy un ejemplo.');
  });

  it('si cambia nombres, comillas o números se le pide de nuevo; si insiste, quedan solo las reglas', async () => {
    const src = 'Ayer Sarubbi habló con 3  "amigos" de ella.';
    const bad = 'Ayer Pérez habló con tres "amigas" de ella.';
    const again = deps(bad, 'Ayer, Sarubbi habló con 3 "amigos" de ella.');
    expect(await fixParagraph(src, 'corregir', 'es', again.d)).toMatchObject({ text: 'Ayer, Sarubbi habló con 3 "amigos" de ella.', ai: true });
    expect(again.prompt.mock.calls[1]![0]).toContain('3, "amigos", Sarubbi');
    const never = deps(bad, bad);
    expect(await fixParagraph(src, 'corregir', 'es', never.d)).toEqual({ ok: true, text: 'Ayer Sarubbi habló con 3 "amigos" de ella.', ai: false, note: 'descartada' });
  });

  it('qué no se puede tocar', () => {
    expect(broken('Mirá https://a.com/x y avisale a @ana.', 'Mirá https://a.com/x. Avisale a @ana.')).toEqual([]);
    expect(broken('Mirá esto con calma.', '¿Mirá esto con calma?')).toEqual(['?']);
    expect(broken('uno dos tres cuatro cinco seis siete ocho nueve diez', 'uno dos')).toEqual(['el largo del texto']);
  });

  it('no puede cambiar palabras que estaban bien', () => {
    const src = 'Hay gente al lado de ella que compro el local.';
    expect(swapped(src, 'Hay gente al lado suya que compró el local.', 'corregir')).toEqual(['suya']);
    expect(swapped(src, 'Hay gente al lado de ella que compró el local.', 'corregir')).toEqual([]);
    expect(swapped(src, 'Existen personas al lado de ella que compraron el local.', 'corregir')).toEqual(['Existen', 'personas']);
  });

  it('sin IA corrige lo que marcan las reglas y lo avisa', async () => {
    const res = await fixAll('Hay gente, qué es con amigo de esos.', (p) => fixParagraph(p, 'corregir', 'es', { g: {}, check: (t) => engine.check(t), invented: () => [] }));
    expect(res.text).toBe('Hay gente, que es como amigo de esos.');
    expect(fixNotice(res)).toContain('Sin IA');
  });

  it('varios párrafos: conserva los renglones y dice dónde va cada cambio', async () => {
    const res = await fixAll('uno mal\n\n  dos bien\n---\ntres mal', async (p) => ({ ok: true, text: p.replace('mal', 'bien'), ai: true }));
    expect(res.text).toBe('uno bien\n\n  dos bien\n---\ntres bien');
    expect(res.paragraphs).toEqual([{ start: 0, before: 'uno mal', after: 'uno bien' }, { start: 24, before: 'tres mal', after: 'tres bien' }]);
  });

  it('elige el mejor modelo instalado', () => {
    expect(fixModels(['gemma3:4b', 'qwen2.5vl:7b', 'qwen2.5:14b-instruct-12k', 'qwen2.5:14b-instruct', 'qwen3-embedding:0.6b', 'qwen2.5:7b-instruct'])).toEqual(['qwen2.5:14b-instruct', 'qwen2.5:7b-instruct', 'gemma3:4b']);
    expect(['qwen2.5:14b-instruct', 'gemma3:4b', 'chrome'].map(modelLabel)).toEqual(['Qwen 14b', 'Gemma 4b', 'IA de Chrome']);
  });

  it('resalta lo que cambió', () => {
    expect(highlight('que es con amigo', 'que es como amigo')).toEqual([{ text: 'que es ', changed: false }, { text: 'como', changed: true }, { text: ' amigo', changed: false }]);
  });
});
