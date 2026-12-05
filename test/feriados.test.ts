import { describe, expect, it } from 'vitest';
import { addCountry, easter, holidayName, isBusinessDay, nationalHolidays, parseOverrides, removeCountry, toggleHoliday } from '../src/feriados';
import { parseButtonSites } from '../src/plantillas';

describe('feriados', () => {
  it('Pascua y los feriados por reglas coinciden con el calendario oficial', () => {
    expect(easter(2026).toDateString()).toBe(new Date(2026, 3, 5).toDateString());
    expect(easter(2027).toDateString()).toBe(new Date(2027, 2, 28).toDateString());
    // 2028 sale de las reglas: Carnaval 28-29/2, Viernes Santo 14/4, 17/6 (sábado) queda, 17/8 (jueves) → lunes 21.
    const y = nationalHolidays(2028);
    for (const d of ['2028-02-28', '2028-02-29', '2028-04-14', '2028-06-17', '2028-08-21', '2028-10-16', '2028-11-20']) expect(y.has(d)).toBe(true);
    expect(nationalHolidays(2026).get('2026-12-07')).toBe('Puente turístico');
  });

  it('días hábiles y marcas propias', () => {
    expect(isBusinessDay(new Date(2026, 11, 7))).toBe(false);
    expect(isBusinessDay(new Date(2026, 11, 9))).toBe(true);
    expect(isBusinessDay(new Date(2026, 11, 12))).toBe(false);
    let o = toggleHoliday(parseOverrides(null), new Date(2026, 11, 9));
    expect(holidayName(new Date(2026, 11, 9), o)).toBe('Marcado por vos');
    o = toggleHoliday(o, new Date(2026, 11, 9));
    o = toggleHoliday(o, new Date(2026, 11, 7));
    expect(o).toEqual({ add: [], remove: ['2026-12-07'], paises: ['AR'], otros: {} });
    expect(isBusinessDay(new Date(2026, 11, 7), o)).toBe(true);
    expect(parseOverrides({ add: ['x', '2026-01-02'], remove: 3 })).toEqual({ add: ['2026-01-02'], remove: [], paises: ['AR'], otros: {} });
  });

  it('sitios del botón (también el formato viejo)', () => {
    expect(parseButtonSites(undefined)).toEqual({ linkedin: true, gmail: true, whatsapp: true, otros: true });
    expect(parseButtonSites('principales')).toEqual({ linkedin: true, gmail: true, whatsapp: true, otros: false });
    expect(parseButtonSites({ whatsapp: false })).toEqual({ linkedin: true, gmail: true, whatsapp: false, otros: true });
  });
});

describe('feriados de otros países', () => {
  const chile = { '2026-09-18': 'Fiestas Patrias', '2026-12-08': 'Inmaculada Concepción' };
  it('suma los feriados del país elegido y dice de qué país es cada uno', () => {
    let o = addCountry(parseOverrides(null), 'CL', chile);
    expect(o.paises).toEqual(['AR', 'CL']);
    expect(holidayName(new Date(2026, 8, 18), o)).toBe('Fiestas Patrias (Chile)');
    expect(holidayName(new Date(2026, 11, 8), o)).toBe('Inmaculada Concepción (Argentina) · Inmaculada Concepción (Chile)');
    expect(isBusinessDay(new Date(2026, 8, 18), o)).toBe(false);
    // Sin Argentina: cuentan solo los de Chile.
    o = removeCountry(o, 'AR');
    expect(holidayName(new Date(2026, 11, 7), o)).toBeNull();
    expect(holidayName(new Date(2026, 8, 18), o)).toBe('Fiestas Patrias');
    o = removeCountry(o, 'CL');
    expect(o).toEqual({ add: [], remove: [], paises: [], otros: {} });
  });
  it('desmarcar un feriado de otro país lo saca solo ese día', () => {
    const o = toggleHoliday(addCountry(parseOverrides(null), 'CL', chile), new Date(2026, 8, 18));
    expect(o.remove).toEqual(['2026-09-18']);
    expect(holidayName(new Date(2026, 8, 18), o)).toBeNull();
  });
  it('lee lo guardado y descarta códigos raros', () => {
    expect(parseOverrides({ paises: ['CL', 'xx', 3], otros: { CL: { '2026-09-18': 'F', mal: 'x' }, zz: {} } })).toEqual({ add: [], remove: [], paises: ['CL'], otros: { CL: { '2026-09-18': 'F' } } });
  });
});
