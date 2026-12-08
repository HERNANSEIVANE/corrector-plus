import { describe, expect, test } from 'vitest';
import { cleanHost, isOff, pageHost, parseSites, SITES_OFF_KEY, TEMPLATE_SITES_OFF_KEY } from '../src/sitios';
import { BACKUP_KEYS } from '../src/respaldo';
import { listsOf, rowsOf } from '../src/sitios-ui';

describe('sitios apagados', () => {
  test('limpia lo que se escribe o se pega', () => {
    expect(cleanHost('https://notificaciones.scba.gov.ar/gestion/gestionpresentacion.aspx')).toBe('notificaciones.scba.gov.ar');
    expect(cleanHost('  WWW.Ejemplo.com/algo ')).toBe('ejemplo.com');
    expect(cleanHost('ejemplo.com:8080')).toBe('ejemplo.com');
    expect(cleanHost('hola')).toBe('');
    expect(cleanHost('')).toBe('');
  });
  test('empieza vacía, sin sitios de entrada; una lista guardada se respeta', () => {
    expect(parseSites(undefined)).toEqual([]);
    expect(parseSites([])).toEqual([]);
    expect(parseSites(['b.com', 'https://a.com/x', 'b.com', 3])).toEqual(['a.com', 'b.com']);
  });
  test('vale para el sitio y sus subdominios, no para parecidos', () => {
    const s = ['scba.gov.ar'];
    expect(isOff('notificaciones.scba.gov.ar', s)).toBe(true);
    expect(isOff('scba.gov.ar', s)).toBe(true);
    expect(isOff('www.scba.gov.ar', s)).toBe(true);
    expect(isOff('noscba.gov.ar', s)).toBe(false);
    expect(isOff('', s)).toBe(false);
  });
  test('en el iframe del editor cuenta el sitio de la página', () => {
    expect(pageHost({ hostname: '', ancestorOrigins: { length: 1, 0: 'https://notificaciones.scba.gov.ar' } })).toBe('notificaciones.scba.gov.ar');
    expect(pageHost({ hostname: 'mail.google.com' })).toBe('mail.google.com');
  });
});

test('cada sitio con lo que no se usa: ida y vuelta entre filas y listas', () => {
  const rows = rowsOf(['a.com', 'c.com'], ['a.com', 'b.com']);
  expect(rows).toEqual([{ site: 'a.com', mode: 'ambos' }, { site: 'b.com', mode: 'plantillas' }, { site: 'c.com', mode: 'corrector' }]);
  expect(listsOf(rows)).toEqual({ noCorrector: ['a.com', 'c.com'], noTemplates: ['a.com', 'b.com'] });
});

test('las dos listas de sitios se copian en Google Drive', () => {
  expect(BACKUP_KEYS).toContain(SITES_OFF_KEY);
  expect(BACKUP_KEYS).toContain(TEMPLATE_SITES_OFF_KEY);
});
