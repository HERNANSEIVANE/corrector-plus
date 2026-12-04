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
    $<HTMLInputElement>('.respaldo').value = '';
    $$('.var').find((b) => b.textContent === 'Nombre')!.click();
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
    await flush();
    expect(area.data.miPerfil).toEqual({ nombre: 'Hernán', apellido: 'Seivane' });
    const mode = $<HTMLSelectElement>('.modo-boton');
    mode.value = 'principales';
    mode.dispatchEvent(new Event('change'));
    await flush();
    expect(area.data.plantillasBoton).toBe('principales');
  });
});
