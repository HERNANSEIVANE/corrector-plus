import { describe, expect, it } from 'vitest';
import { easter, holidayName, isBusinessDay, nationalHolidays, parseOverrides, toggleHoliday } from '../src/feriados';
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
    expect(o).toEqual({ add: [], remove: ['2026-12-07'] });
    expect(isBusinessDay(new Date(2026, 11, 7), o)).toBe(true);
    expect(parseOverrides({ add: ['x', '2026-01-02'], remove: 3 })).toEqual({ add: ['2026-01-02'], remove: [] });
  });

  it('sitios del botón (también el formato viejo)', () => {
    expect(parseButtonSites(undefined)).toEqual({ linkedin: true, gmail: true, whatsapp: true, otros: true });
    expect(parseButtonSites('principales')).toEqual({ linkedin: true, gmail: true, whatsapp: true, otros: false });
    expect(parseButtonSites({ whatsapp: false })).toEqual({ linkedin: true, gmail: true, whatsapp: false, otros: true });
  });
});
