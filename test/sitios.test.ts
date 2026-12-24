// @vitest-environment jsdom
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

describe('sitios donde funciona', () => {
  test('de entrada, solo WhatsApp Web, LinkedIn, Google Docs, X, Facebook e Instagram', async () => {
    const { DEFAULT_SITES, parseActive, parseMode, runsHere, SITES_MODE_KEY, SITES_ON_KEY } = await import('../src/sitios');
    expect(DEFAULT_SITES).toEqual(['docs.google.com', 'facebook.com', 'instagram.com', 'linkedin.com', 'web.whatsapp.com', 'x.com']);
    const on = parseActive(undefined);
    const mode = parseMode(undefined);
    expect(mode).toBe('lista');
    for (const h of ['web.whatsapp.com', 'www.linkedin.com', 'docs.google.com', 'x.com', 'www.facebook.com', 'www.instagram.com']) expect(runsHere(h, mode, on)).toBe(true);
    for (const h of ['mail.google.com', 'netflix.com', 'clarin.com', 'whatsapp.com', '']) expect(runsHere(h, mode, on)).toBe(false);
    expect(runsHere('clarin.com', 'todos', on)).toBe(true);
    // Una lista vacía guardada se respeta; lo que se agrega suma.
    expect(parseActive([])).toEqual([]);
    expect(runsHere('mail.google.com', 'lista', parseActive(['https://mail.google.com/mail', 'linkedin.com']))).toBe(true);
    expect(BACKUP_KEYS).toContain(SITES_MODE_KEY);
    expect(BACKUP_KEYS).toContain(SITES_ON_KEY);
  });

  test('la sección de la configuración agrega, borra y cambia el modo', async () => {
    const { activeSitesSection } = await import('../src/sitios-ui');
    const data: Record<string, unknown> = {};
    const area = { get: async (k: string) => ({ [k]: data[k] }), set: async (o: Record<string, unknown>) => void Object.assign(data, o) };
    const said: string[] = [];
    const sec = await activeSitesSection(document, area, (m) => said.push(m));
    const sites = () => [...sec.querySelectorAll('.sitios-activos .texto')].map((e) => e.textContent);
    expect(sites()).toEqual(['docs.google.com', 'facebook.com', 'instagram.com', 'linkedin.com', 'web.whatsapp.com', 'x.com']);
    sec.querySelector<HTMLInputElement>('.sitio-activo-nuevo')!.value = 'https://mail.google.com/mail/u/0/';
    sec.querySelector<HTMLButtonElement>('.agregar-sitio-activo')!.click();
    await new Promise((r) => setTimeout(r));
    expect(data.sitiosActivos).toEqual(['docs.google.com', 'facebook.com', 'instagram.com', 'linkedin.com', 'mail.google.com', 'web.whatsapp.com', 'x.com']);
    sec.querySelector<HTMLButtonElement>('button[aria-label="Dejar de usar en «linkedin.com»"]')!.click();
    await new Promise((r) => setTimeout(r));
    expect(sites()).toEqual(['docs.google.com', 'facebook.com', 'instagram.com', 'mail.google.com', 'web.whatsapp.com', 'x.com']);
    const todos = sec.querySelector<HTMLInputElement>('input[value="todos"]')!;
    todos.checked = true;
    todos.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r));
    expect(data.sitiosModo).toBe('todos');
    expect(sec.querySelector<HTMLElement>('.sitios-activos')!.hidden).toBe(true);
  });
});

describe('sitios de entrada nuevos', () => {
  test('se suman una sola vez a una lista guardada', async () => {
    const { addNewDefaults } = await import('../src/sitios');
    expect(addNewDefaults({ sitiosActivos: ['linkedin.com', 'mail.google.com'] })).toEqual({ sitiosSumados: true, sitiosActivos: ['facebook.com', 'instagram.com', 'linkedin.com', 'mail.google.com', 'x.com'] });
    expect(addNewDefaults({ sitiosSumados: true, sitiosActivos: ['linkedin.com'] })).toBeNull();
    expect(addNewDefaults({})).toEqual({ sitiosSumados: true });
    expect(addNewDefaults({ sitiosActivos: [] })).toEqual({ sitiosSumados: true });
  });
});

describe('una vez por cuadro', () => {
  test('la primera corre en el momento y las seguidas se juntan en una', async () => {
    const { porCuadro } = await import('../src/cuadro');
    const frames: Array<() => void> = [];
    const win = { requestAnimationFrame: (f: () => void) => frames.push(f), cancelAnimationFrame: () => {} } as unknown as Window;
    let n = 0;
    const f = porCuadro(win, () => n++);
    f(); f(); f(); f();
    expect(n).toBe(1);
    frames.shift()!();
    expect(n).toBe(2);
    frames.shift()!();
    expect(n).toBe(2);
    f();
    expect(n).toBe(3);
  });
});
