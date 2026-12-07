import { describe, expect, it } from 'vitest';
import { merge3, parseSnapshot, plan, type Snapshot } from '../src/respaldo';

const snap = (keys: Snapshot['keys']): Snapshot => ({ app: 'corrector-plus', version: 1, savedAt: 1, keys });

describe('copia en Drive', () => {
  it('primera vez sin nada en Drive: sube todo lo de esta compu', () => {
    const p = plan({ userWords: ['hola'], nivel: 'suave' }, {}, null, 100);
    expect(p.apply).toEqual({});
    expect(p.upload!.keys['nivel']).toEqual({ value: 'suave', modified: 100 });
  });

  it('compu nueva vacía: trae todo de Drive y no vuelve a subir', () => {
    const remote = snap({ nivel: { value: 'suave', modified: 50 } });
    const p = plan({}, {}, remote, 100);
    expect(p.apply).toEqual({ nivel: { value: 'suave', modified: 50 } });
    expect(p.upload).toBeNull();
  });

  it('gana el último que se cambió', () => {
    const remote = snap({ nivel: { value: 'suave', modified: 50 } });
    expect(plan({ nivel: 'estricto' }, { nivel: 80 }, remote, 100).apply).toEqual({});
    expect(plan({ nivel: 'estricto' }, { nivel: 80 }, remote, 100).upload!.keys['nivel']!.value).toBe('estricto');
    expect(plan({ nivel: 'estricto' }, { nivel: 20 }, remote, 100).apply['nivel']!.value).toBe('suave');
  });

  it('la primera vez con datos en las dos: suma las palabras', () => {
    const key = 'userWords';
    const remote = snap({ [key]: { value: ['b'], modified: 50 } });
    const p = plan({ [key]: ['a'] }, {}, remote, 100);
    expect(p.apply[key]!.value).toEqual(['b', 'a']);
  });

  it('ignora archivos que no son de la extensión', () => {
    expect(parseSnapshot({ app: 'otra', keys: {} })).toBeNull();
    expect(parseSnapshot(null)).toBeNull();
    expect(parseSnapshot({ app: 'corrector-plus', keys: { x: { value: 1 } } })!.keys).toEqual({});
  });

  it('dos compus agregan palabras distintas: quedan todas (no gana la última)', () => {
    const base = { userWords: ['a'] };
    const remote = snap({ userWords: { value: ['a', 'remota'], modified: 90 } });
    const p = plan({ userWords: ['a', 'local'] }, { userWords: 80 }, remote, 100, base);
    expect(p.apply['userWords']!.value).toEqual(['a', 'local', 'remota']);
    expect(p.upload!.keys['userWords']!.value).toEqual(['a', 'local', 'remota']);
    expect(p.synced['userWords']).toEqual(['a', 'local', 'remota']);
  });

  it('lo borrado en una compu se borra también en la otra', () => {
    const base = { userWords: ['a', 'b'] };
    const remote = snap({ userWords: { value: ['a', 'b', 'nueva'], modified: 90 } });
    const p = plan({ userWords: ['a'] }, { userWords: 95 }, remote, 100, base);
    expect(p.apply['userWords']!.value).toEqual(['a', 'nueva']);
  });

  it('plantillas: suma las nuevas de cada compu, borra las borradas y en la misma gana la más reciente', () => {
    const t = (id: string, body: string, updated: number) => ({ id, name: id, folder: '', subject: '', body, created: 1, updated });
    const b = { folders: ['A'], items: [t('1', 'uno', 1), t('2', 'dos', 1), t('3', 'tres', 1)] };
    const l = { folders: ['A', 'B'], items: [t('1', 'uno editada acá', 5), t('3', 'tres', 1), t('4', 'nueva acá', 5)] };
    const r = { folders: ['A'], items: [t('1', 'uno editada allá', 9), t('2', 'dos', 1), t('3', 'tres', 1), t('5', 'nueva allá', 9)] };
    const out = merge3(b, l, r, 'l') as typeof b;
    expect(out.folders).toEqual(['A', 'B']);
    expect(out.items.map((x) => `${x.id}:${x.body}`)).toEqual(['1:uno editada allá', '3:tres', '4:nueva acá', '5:nueva allá']);
  });

  it('lo aprendido se suma y los contadores quedan con el mayor', () => {
    const b = { fixes: { x: 'y' }, accepted: [], bigrams: { 'de la': 3 } };
    const l = { fixes: { x: 'y', acá: 'local' }, accepted: ['uno'], bigrams: { 'de la': 5 } };
    const r = { fixes: { x: 'y', allá: 'remoto' }, accepted: ['dos'], bigrams: { 'de la': 4, 'en el': 1 } };
    expect(merge3(b, l, r, 'r')).toEqual({ fixes: { x: 'y', acá: 'local', allá: 'remoto' }, accepted: ['uno', 'dos'], bigrams: { 'de la': 5, 'en el': 1 } });
  });

  it('un dato suelto cambiado distinto en las dos: gana el último cambio', () => {
    const remote = snap({ nivel: { value: 'suave', modified: 90 } });
    expect(plan({ nivel: 'estricto' }, { nivel: 80 }, remote, 100, { nivel: 'normal' }).apply['nivel']!.value).toBe('suave');
  });

  it('Mis datos de una versión anterior (sin cargo ni empresa) no borra esos campos', () => {
    const base = { miPerfil: { nombre: 'Hernán', apellido: 'Seivane', cargo: 'Director' } };
    const remote = snap({ miPerfil: { value: { nombre: 'Hernán', apellido: 'Seivane E.' }, modified: 90 } });
    const p = plan({ miPerfil: { nombre: 'Hernán', apellido: 'Seivane', cargo: 'Director' } }, { miPerfil: 80 }, remote, 100, base);
    expect(p.apply['miPerfil']!.value).toEqual({ nombre: 'Hernán', apellido: 'Seivane E.', cargo: 'Director' });
  });

  it('sin base (venía de una versión anterior) suma las palabras en vez de pisarlas', () => {
    const remote = snap({ userWords: { value: ['remota'], modified: 90 } });
    expect(plan({ userWords: ['local'] }, { userWords: 80 }, remote, 100).apply['userWords']!.value).toEqual(['remota', 'local']);
  });
});

