import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VARIABLES } from '../src/plantillas';

// La ayuda se mantiene al día: si se agrega una variable o se nombra una captura que no existe, falla.
const html = readFileSync('src/ayuda.html', 'utf8');

describe('página de ayuda', () => {
  it('explica todas las variables de las plantillas', () => {
    const missing = VARIABLES.map((v) => `{{${v.token}}}`).filter((t) => !html.includes(t));
    expect(missing).toEqual([]);
  });

  it('todas las capturas existen (se rehacen con scripts/capturas.py)', () => {
    const imgs = [...html.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]!);
    expect(imgs.length).toBeGreaterThan(5);
    expect(imgs.filter((src) => !existsSync(src))).toEqual([]);
  });
});
