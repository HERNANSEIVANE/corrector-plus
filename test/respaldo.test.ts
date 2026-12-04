import { describe, expect, it } from 'vitest';
import { parseSnapshot, plan, type Snapshot } from '../src/respaldo';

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
});
