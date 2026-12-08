// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { startTemplatesAdmin } from '../src/plantillas-admin';
import { EXPORT_APP, parseStore } from '../src/plantillas';

const memory = (data: Record<string, unknown>) => ({
  data,
  async get(k: string) {
    return { [k]: data[k] };
  },
  async set(items: Record<string, unknown>) {
    Object.assign(data, items);
  },
});
const flush = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T;
const $$ = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const type = (sel: string, value: string) => {
  const el = $<HTMLInputElement>(sel);
  el.value = value;
  el.dispatchEvent(new Event('input'));
  el.dispatchEvent(new Event('change'));
};

describe('página de plantillas', () => {
  it('crea, edita, busca, mueve y borra', async () => {
    const area = memory({ plantillas: { folders: ['PEP'], items: [] } });
    const prompts = ['Vendedores'];
    let downloaded = '';
    await startTemplatesAdmin(document, area, { confirm: () => true, prompt: () => prompts.shift() ?? null, download: (_n, j) => (downloaded = j), now: () => new Date(2026, 11, 7, 10) });
    expect($('.vacio').textContent).toMatch(/Todavía no tenés plantillas/);

    $('.nueva').click();
    type('.nombre', 'Conexión');
    $<HTMLTextAreaElement>('.cuerpo').value = '¿Cómo estás ';
    $<HTMLTextAreaElement>('.cuerpo').setSelectionRange(12, 12);
    $$('.var').find((b) => b.textContent === 'Nombre')!.click();
    expect($('.mini h3').textContent).toBe('Insertar «Nombre»');
    $('.insertar').click();
    expect($('.mini')).toBeNull();
    $<HTMLTextAreaElement>('.cuerpo').setRangeText('?', 22, 22, 'end');
    $('.cuerpo').dispatchEvent(new Event('input'));
    expect($<HTMLTextAreaElement>('.cuerpo').value).toBe('¿Cómo estás {{nombre}}?');
    expect($('.vista-previa').textContent).toBe('¿Cómo estás Juan?');
    const sel = $<HTMLSelectElement>('.carpeta');
    sel.value = 'PEP';
    sel.dispatchEvent(new Event('change'));
    $('.guardar').click();
    await flush();
    let store = parseStore(area.data.plantillas);
    expect(store.items).toMatchObject([{ name: 'Conexión', folder: 'PEP', body: '¿Cómo estás {{nombre}}?' }]);
    expect($$('.tarjeta').length).toBe(1);

    // Editar
    $('.tarjeta').click();
    type('.nombre', 'Conexión PEP');
    $('.guardar').click();
    await flush();
    expect(parseStore(area.data.plantillas).items[0]!.name).toBe('Conexión PEP');

    // Buscar
    type('.q', 'nada que ver');
    expect($$('.tarjeta').length).toBe(0);
    type('.q', 'conexion');
    expect($$('.tarjeta').length).toBe(1);

    // Mover a carpeta nueva con la selección
    const box = $<HTMLInputElement>('.marca');
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    const move = $<HTMLSelectElement>('.mover');
    move.value = '+';
    move.dispatchEvent(new Event('change'));
    await flush();
    store = parseStore(area.data.plantillas);
    expect(store.items[0]!.folder).toBe('Vendedores');
    expect($$('.carpeta-item').map((b) => b.firstChild!.textContent)).toEqual(['Todas', 'PEP', 'Vendedores']);

    // Exportar y borrar
    $('.exportar').click();
    expect(JSON.parse(downloaded)).toMatchObject({ app: EXPORT_APP, items: [{ name: 'Conexión PEP' }] });
    $<HTMLInputElement>('.todas').checked = true;
    $<HTMLInputElement>('.todas').dispatchEvent(new Event('change'));
    $('.borrar-seleccionadas').click();
    await flush();
    expect(parseStore(area.data.plantillas).items).toEqual([]);
  });

  it('guarda mis datos y dónde mostrar el botón', async () => {
    const area = memory({});
    await startTemplatesAdmin(document, area, { confirm: () => true, prompt: () => null, download() {} });
    type('.mi-nombre', ' Hernán ');
    type('.mi-apellido', 'Seivane');
    type('.mi-cargo', 'Director');
    await flush();
    expect(area.data.miPerfil).toMatchObject({ nombre: 'Hernán', apellido: 'Seivane', cargo: 'Director', empresa: '' });
    const wa = $<HTMLInputElement>('.sitio-whatsapp');
    expect(wa.checked).toBe(true);
    wa.checked = false;
    wa.dispatchEvent(new Event('change'));
    await flush();
    expect(area.data.plantillasBoton).toEqual({ linkedin: true, gmail: true, whatsapp: false, otros: true });
  });

  it('la misma lista de sitios que en la configuración', async () => {
    const area = memory({ sitiosApagados: ['a.com'], plantillasSitiosApagados: ['a.com', 'b.com'] });
    await startTemplatesAdmin(document, area, { confirm: () => true, prompt: () => null, download() {} });
    expect([...document.querySelectorAll('.sitios-apagados .texto')].map((e) => e.textContent)).toEqual(['a.com', 'b.com']);
    expect([...document.querySelectorAll<HTMLSelectElement>('.sitios-apagados .sitio-modo')].map((e) => e.value)).toEqual(['ambos', 'plantillas']);
    type('.sitio-nuevo', 'c.com');
    $<HTMLSelectElement>('.sitio-modo-nuevo').value = 'corrector';
    $('.agregar-sitio').click();
    await flush();
    expect(area.data.sitiosApagados).toEqual(['a.com', 'c.com']);
    expect(area.data.plantillasSitiosApagados).toEqual(['a.com', 'b.com']);
  });

  it('respaldo de una variable y fecha en días hábiles con el calendario de feriados', async () => {
    const area = memory({});
    await startTemplatesAdmin(document, area, { confirm: () => true, prompt: () => null, download() {}, now: () => new Date(2026, 11, 4, 10) });
    $('.nueva').click();
    $$('.var').find((b) => b.textContent === 'Nombre')!.click();
    type('.respaldo', 'amigo');
    $('.insertar').click();
    expect($<HTMLTextAreaElement>('.cuerpo').value).toBe('{{nombre|amigo}}');

    // Viernes 4/12/2026: 1 día hábil salta el puente del 7 y el feriado del 8.
    $$('.var').find((b) => b.textContent === 'Fecha…')!.click();
    expect($('.resultado').textContent).toBe('Si la usás hoy, pone: «miércoles 9 de diciembre»');
    expect($$('.mini .dia.feriado').map((d) => d.textContent)).toEqual(['7', '8', '25']);
    expect($('.mini .dia.destino').textContent).toBe('9');
    $('.tipo-corridos').click();
    expect($('.resultado').textContent).toBe('Si la usás hoy, pone: «sábado 5 de diciembre»');
    type('.dias-n', '3');
    $('.tipo-habiles').click();
    expect($('.resultado').textContent).toBe('Si la usás hoy, pone: «viernes 11 de diciembre»');
    // Marcar el 9 como feriado propio corre la fecha.
    $$('.mini .dia').find((d) => d.dataset.fecha === '2026-12-09')!.click();
    await flush();
    expect(area.data.feriadosPropios).toEqual({ add: ['2026-12-09'], remove: [], paises: ['AR'], otros: {} });
    $('.insertar').click();
    expect($<HTMLTextAreaElement>('.cuerpo').value).toBe('{{nombre|amigo}}{{fecha +3 hábiles}}');
    expect($('.vista-previa').textContent).toBe('Juanlunes 14 de diciembre');
  });
});
