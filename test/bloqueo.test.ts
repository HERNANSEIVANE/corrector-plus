// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ALLOW_RULE_ID, BLOCK_ALLOW_KEY, BLOCK_DEFAULTS, BLOCK_FILTERS_KEY, BLOCK_KEY, cleanFilters, cleanSettings, CUSTOM_FIRST_ID, enabledLists, hideFilter, ownRules } from '../src/bloqueo';
import { insertHidden, keysOf, selectorOf, startBlocking, startPicker } from '../src/bloqueo-content';
import { blockerSection } from '../src/bloqueo-ui';
import { BACKUP_KEYS } from '../src/respaldo';

describe('configuración del bloqueador', () => {
  it('por defecto: activado y solo anuncios', () => {
    expect(cleanSettings(undefined)).toEqual(BLOCK_DEFAULTS);
    expect(enabledLists(cleanSettings(null))).toEqual(['anuncios']);
    expect(enabledLists(cleanSettings({ activo: false }))).toEqual([]);
    expect(enabledLists(cleanSettings({ listas: { cookies: true, anuncios: 'x' } }))).toEqual(['anuncios', 'cookies']);
  });
  it('se copia en Drive', () => {
    for (const k of [BLOCK_KEY, BLOCK_ALLOW_KEY, BLOCK_FILTERS_KEY]) expect(BACKUP_KEYS).toContain(k);
  });
  it('filtros propios y sitios permitidos', () => {
    const s = cleanSettings(null);
    const own = ownRules(s, ['diario.com'], ['||malo.com^', 'x.com##.aviso', 'ad', '! nota']);
    expect(own.rules).toEqual([
      { id: CUSTOM_FIRST_ID, priority: 2, action: { type: 'block' }, condition: { requestDomains: ['malo.com'] } },
      { id: ALLOW_RULE_ID, priority: 100, action: { type: 'allowAllRequests' }, condition: { requestDomains: ['diario.com'], resourceTypes: ['main_frame'] } },
    ]);
    expect(own.cosmetic.s).toEqual({ 'x.com': ['.aviso'] });
    expect(own.bad).toEqual(['ad']);
    expect(ownRules(cleanSettings({ activo: false }), ['diario.com'], ['||malo.com^']).rules).toEqual([]);
  });
  it('limpieza', () => {
    expect(cleanFilters([' a ', 'a', '', 3])).toEqual(['a']);
    expect(hideFilter('https://www.x.com/nota', ' .aviso ')).toBe('x.com##.aviso');
    expect(hideFilter('x.com', '.a{}')).toBe('');
  });
});

describe('en la página', () => {
  it('claves nuevas de clases e ids', () => {
    document.body.innerHTML = '<div id="a" class="x y"></div><p class="x z"></p>';
    const seen = new Set<string>();
    expect(keysOf(document.body.querySelectorAll('*'), seen)).toEqual(['#a', '.x', '.y', '.z']);
    expect(keysOf(document.body.querySelectorAll('*'), seen)).toEqual([]);
  });
  it('un selector inválido no arrastra a los demás', () => {
    const rules: string[] = [];
    const sheet = { cssRules: rules as unknown as CSSRuleList, insertRule(r: string) { if (r.includes('MALO')) throw new Error('no'); rules.push(r); return 0; } };
    expect(insertHidden(sheet, ['.a', '.b', 'MALO', '.c', '.d'], 4)).toBe(4);
    expect(rules.join('')).not.toContain('MALO');
    expect(rules.join('|')).toContain('.c');
  });
  it('selector propuesto', () => {
    document.body.innerHTML = '<div id="top"><section><span></span><span class="ad grande"></span><span></span></section></div><div id="x12345"></div>';
    const spans = document.querySelectorAll('span');
    expect(selectorOf(document.getElementById('top')!)).toBe('#top');
    expect(selectorOf(spans[1]!)).toBe('span.ad.grande');
    expect(selectorOf(spans[2]!)).toBe('#top > section > span:nth-of-type(3)');
    expect(selectorOf(document.getElementById('x12345')!)).toBe('body > div:nth-of-type(2)');
  });
  it('pide lo del sitio, lo general y lo que aparece; oculta lo que le contestan', async () => {
    document.body.innerHTML = '<div class="ad"></div>';
    const asked: string[][] = [];
    const ask = async (msg: object) => {
      const m = msg as { keys: string[] };
      asked.push(m.keys);
      return { ok: true, activo: true, selectors: m.keys.includes('.ad') ? ['.ad'] : m.keys.includes('.tarde') ? ['.tarde'] : [] };
    };
    startBlocking(document, ask, 'x.com');
    await new Promise((r) => setTimeout(r, 120));
    expect(asked[0]).toEqual(['+', '*']);
    expect(asked[1]).toContain('.ad');
    const css = () => [...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => r.cssText)).join('\n');
    expect(css()).toContain('.ad');
    document.body.insertAdjacentHTML('beforeend', '<p class="tarde"></p>');
    await new Promise((r) => setTimeout(r, 150));
    expect(css()).toContain('.tarde');
  });
  it('si el sitio está permitido no oculta nada', async () => {
    document.head.innerHTML = '';
    document.body.innerHTML = '<div class="ad"></div>';
    startBlocking(document, async () => ({ ok: true, activo: false, selectors: [] }), 'x.com');
    await new Promise((r) => setTimeout(r, 120));
    expect([...document.styleSheets].flatMap((s) => [...s.cssRules]).length).toBe(0);
  });
  it('«Bloquear este elemento» manda el selector elegido', async () => {
    document.body.innerHTML = '<div class="caja"><img class="aviso"></div>';
    const sent: object[] = [];
    const picker = startPicker(document, async (m) => void sent.push(m), 'x.com');
    document.querySelector('img')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    picker.open();
    const root = document.querySelector('[data-navaja-suiza]')!.shadowRoot!;
    expect(root.querySelector('input')!.value).toBe('img.aviso');
    (root.querySelectorAll('button')[0] as HTMLButtonElement).click();
    expect(root.querySelector('input')!.value).toBe('div.caja');
    (root.querySelector('.si') as HTMLButtonElement).click();
    expect(sent).toEqual([{ type: 'bloqueo-agregar', host: 'x.com', selector: 'div.caja' }]);
    expect(document.querySelector('[data-navaja-suiza]')).toBeNull();
  });
});

describe('sección de la configuración', () => {
  const area = () => {
    const data: Record<string, unknown> = {};
    return { data, get: async (k: string) => ({ [k]: data[k] }), set: async (items: Record<string, unknown>) => void Object.assign(data, items) };
  };
  const tick = () => new Promise((r) => setTimeout(r, 0));
  it('prende listas, agrega sitios y filtros, y avisa si Chrome rechaza', async () => {
    const a = area();
    const said: Array<[string, boolean | undefined]> = [];
    let error = '';
    const sec = await blockerSection(document, a, (m, e) => void said.push([m, e]), { apply: async () => error, lists: async () => ({ armado: '2026-12-13', listas: [{ id: 'anuncios', fuentes: [{ nombre: 'EasyList', fecha: '' }], reglas: 10, ocultar: 5 }] }) });
    document.body.replaceChildren(sec);
    expect((sec.querySelector('#bloqueo-anuncios') as HTMLInputElement).checked).toBe(true);
    expect(sec.querySelector('#bloqueo-listas')!.textContent).toContain('EasyList');
    expect(sec.textContent).toContain('13/12/2026');
    (sec.querySelector('#bloqueo-cookies') as HTMLInputElement).click();
    await tick();
    expect(cleanSettings(a.data[BLOCK_KEY]).listas.cookies).toBe(true);
    (sec.querySelector('#bloqueo-sitio-nuevo') as HTMLInputElement).value = 'https://www.eleconomista.com.ar/nota';
    (sec.querySelector('#bloqueo-agregar-sitio') as HTMLButtonElement).click();
    await tick();
    expect(a.data[BLOCK_ALLOW_KEY]).toEqual(['eleconomista.com.ar']);
    const f = sec.querySelector('#bloqueo-filtro-nuevo') as HTMLInputElement;
    f.value = 'ad';
    (sec.querySelector('#bloqueo-agregar-filtro') as HTMLButtonElement).click();
    expect(said.at(-1)![1]).toBe(true);
    f.value = '/ads/track/*';
    error = 'cupo lleno';
    (sec.querySelector('#bloqueo-agregar-filtro') as HTMLButtonElement).click();
    await tick();
    expect(a.data[BLOCK_FILTERS_KEY]).toEqual(['/ads/track/*']);
    expect(said.at(-1)).toEqual(['Chrome no aceptó el cambio: cupo lleno', true]);
    (sec.querySelector('#bloqueo-activo') as HTMLInputElement).click();
    await tick();
    expect((sec.querySelector('#bloqueo-anuncios') as HTMLInputElement).disabled).toBe(true);
  });
});
