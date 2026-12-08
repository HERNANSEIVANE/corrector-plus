// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  addDays, cleanName, emptyContact, parseProfile, exportTemplates, mergeTemplates, moveTemplates, parseStore, parseTemplatesImport, removeFolder, renameFolder, render,
  search, sortTemplates, splitName, upsert, usesContact, type Template,
} from '../src/plantillas';
import { detectContact, siteOf } from '../src/contacto';
import { insertText, startTemplates } from '../src/plantillas-ui';

const t = (id: string, name: string, body: string, folder = ''): Template => ({ id, name, folder, subject: '', body, created: 0, updated: 0 });
const lunes = new Date(2026, 11, 7, 10, 0); // lunes 7/12/2026, 10 h
const ctx = (contact = {}) => ({ contact: { ...emptyContact(), ...contact }, me: parseProfile({ nombre: 'Hernán', apellido: 'Seivane' }), now: lunes });

describe('variables', () => {
  it('completa los datos del contacto y los míos', () => {
    expect(render('Hola {{nombre}} {{apellido}}, soy {{mi nombre completo}}.', ctx({ nombre: 'Juan', apellido: 'Pérez' }))).toBe('Hola Juan Pérez, soy Hernán Seivane.');
    expect(render('{{ Nombre Completo }} - {{cargo}} en {{empresa}}', ctx({ nombre: 'Ana', apellido: 'Gómez', cargo: 'CEO', empresa: 'ACME' }))).toBe('Ana Gómez - CEO en ACME');
  });

  it('sin dato: usa el respaldo o se va con el espacio', () => {
    expect(render('Hola {{nombre|amigo}}!', ctx())).toBe('Hola amigo!');
    expect(render('¿Cómo estás {{nombre}}? Te escribo', ctx())).toBe('¿Cómo estás? Te escribo');
    expect(render('Hola {{nombre}}, ¿cómo va?', ctx())).toBe('Hola, ¿cómo va?');
    expect(render('Hola {{nombre}}', ctx())).toBe('Hola');
  });

  it('fechas en días hábiles (sin feriados) o corridos, con o sin tilde; saludo y día hábil', () => {
    const viernes = new Date(2026, 11, 4, 21, 0);
    expect(render('{{fecha}}', ctx())).toBe('lunes 7 de diciembre');
    // El 7/12/2026 es puente y el 8 feriado.
    expect(render('{{fecha +1 hábil}} / {{fecha +3 días}}', { ...ctx(), now: viernes })).toBe('miércoles 9 de diciembre / lunes 7 de diciembre');
    expect(render('{{fecha +1 habil}}|{{fecha +1 dias habiles}}|{{Fecha +1 HÁBILES}}|{{fecha +3 corridos}}|{{fecha +3 dias}}', { ...ctx(), now: viernes })).toBe(
      'miércoles 9 de diciembre|miércoles 9 de diciembre|miércoles 9 de diciembre|lunes 7 de diciembre|lunes 7 de diciembre',
    );
    expect(render('{{fecha +5 hábiles}}', ctx())).toBe('martes 15 de diciembre');
    expect(render('{{fecha +1 hábil}}', { ...ctx(), now: viernes, holidays: { add: ['2026-12-09'], remove: ['2026-12-07'], paises: ['AR'], otros: {} } })).toBe('lunes 7 de diciembre');
    expect(render('{{saludo}}', ctx())).toBe('Buen día');
    expect(render('{{saludo}}', { ...ctx(), now: viernes })).toBe('Buenas noches');
    expect(render('{{si hábil|hoy|el lunes}}', { ...ctx(), now: new Date(2026, 11, 9) })).toBe('hoy');
    expect(render('{{si hábil|hoy|otro día}}', ctx())).toBe('otro día');
    expect(render('{{si hábil|hoy|el lunes}}', { ...ctx(), now: new Date(2026, 11, 5) })).toBe('el lunes');
    expect(addDays(new Date(2026, 11, 31), 1, true).getDate()).toBe(4);
  });

  it('mis datos: título, cargo, empresa, contacto y firma armada sin renglones vacíos', () => {
    const me = parseProfile({ titulo: 'Dr.', nombre: 'Hernán', apellido: 'Seivane', cargo: 'Director', empresa: 'Tacticasoft', telefono: '11 5555-5555', web: 'tacticasoft.com' });
    const c = { ...ctx(), me };
    expect(render('{{mi título}} {{mi nombre completo}}, {{mi cargo}} de {{mi empresa}}. Tel: {{mi teléfono}}', c)).toBe('Dr. Hernán Seivane, Director de Tacticasoft. Tel: 11 5555-5555');
    expect(render('{{mi email|sin mail}}', c)).toBe('sin mail');
    expect(render('{{mi firma}}', c)).toBe('Dr. Hernán Seivane\nDirector · Tacticasoft\n11 5555-5555\ntacticasoft.com');
    expect(parseProfile({ nombre: 'Ana' })).toEqual({ titulo: '', nombre: 'Ana', apellido: '', cargo: '', empresa: '', telefono: '', email: '', web: '' });
  });

  it('deja como está lo que no es una variable', () => {
    expect(render('Precio {{otra cosa}} y {llaves}', ctx())).toBe('Precio {{otra cosa}} y {llaves}');
    expect(usesContact('Hola {{nombre|x}}')).toBe(true);
    expect(usesContact('Hola {{mi nombre}} {{fecha}}')).toBe(false);
  });
});

describe('nombres', () => {
  it('limpia lo que agregan los perfiles', () => {
    expect(cleanName('JUAN PÉREZ, MBA 🚀')).toBe('Juan Pérez');
    expect(cleanName('Lic. María José de la Fuente (ella)')).toBe('María José de la Fuente');
    expect(cleanName('Clark Kent | Sales')).toBe('Clark Kent');
    expect(cleanName('ana o’neil')).toBe('Ana O’Neil');
    expect(cleanName('Dr. Pablo McDonald')).toBe('Pablo McDonald');
  });
  it('separa nombre y apellido; un teléfono no es nombre', () => {
    expect(splitName('Juan Carlos Pérez')).toEqual({ nombre: 'Juan', apellido: 'Carlos Pérez' });
    expect(splitName('+54 9 11 5555-1234')).toEqual({ nombre: '', apellido: '' });
    expect(splitName('juan@acme.com')).toEqual({ nombre: '', apellido: '' });
  });
});

describe('plantillas guardadas', () => {
  it('valida lo guardado y arma la lista de carpetas', () => {
    const s = parseStore({ folders: ['PEP', 3], items: [t('a', 'Uno', 'x', 'Ventas'), { id: '' }, t('a', 'dup', 'y'), 'basura'] });
    expect(s.items.map((i) => i.id)).toEqual(['a']);
    expect(s.folders).toEqual(['PEP', 'Ventas']);
    expect(parseStore(null)).toEqual({ folders: [], items: [] });
  });

  it('busca sin tildes, ordena por uso y mueve, renombra y borra carpetas', () => {
    let s = parseStore({ items: [t('a', 'Conexión vendedores', 'Hola', 'Vendedores'), t('b', 'PEP', 'Comité', 'PEP'), t('c', 'Examen', 'técnico', 'Soporte')] });
    expect(search(s.items, 'conexion').map((i) => i.id)).toEqual(['a']);
    expect(search(s.items, 'tecnico').map((i) => i.id)).toEqual(['c']);
    expect(search(s.items, '', 'PEP').map((i) => i.id)).toEqual(['b']);
    expect(sortTemplates(s.items, { c: { n: 5, last: 1 }, b: { n: 2, last: 1 } }, 'uso').map((i) => i.id)).toEqual(['c', 'b', 'a']);
    s = moveTemplates(s, new Set(['a', 'b']), 'Nueva');
    expect(s.items.map((i) => i.folder)).toEqual(['Nueva', 'Nueva', 'Soporte']);
    s = renameFolder(s, 'Nueva', 'Ventas');
    expect(s.folders).toContain('Ventas');
    expect(s.folders).not.toContain('Nueva');
    s = removeFolder(s, 'Ventas');
    expect(s.items.map((i) => i.folder)).toEqual(['', '', 'Soporte']);
    expect(s.folders).toEqual(['Vendedores', 'PEP', 'Soporte']);
  });

  it('exporta e importa, sumando lo importado', () => {
    const cur = upsert(parseStore({}), t('a', 'Uno', 'viejo', 'X'));
    const inc = parseTemplatesImport(JSON.parse(JSON.stringify(exportTemplates(parseStore({ items: [t('a', 'Uno', 'nuevo', 'X'), t('b', 'Dos', 'y', 'Y')] })))));
    const m = mergeTemplates(cur, inc);
    expect(m.items.map((i) => i.body)).toEqual(['nuevo', 'y']);
    expect(() => parseTemplatesImport({ userWords: [] })).toThrow(/no es una exportación/);
  });
});

let where = new URL('https://ejemplo.com/');
const page = (url: string, html: string) => {
  where = new URL(url);
  const doc = document.implementation.createHTMLDocument('x');
  doc.body.innerHTML = html;
  return doc;
};
const detect = (el: Element) => detectContact(el, where);

describe('a quién le escribís', () => {
  it('reconoce los sitios', () => {
    expect(siteOf('www.linkedin.com')).toBe('linkedin');
    expect(siteOf('mail.google.com')).toBe('gmail');
    expect(siteOf('web.whatsapp.com')).toBe('whatsapp');
    expect(siteOf('ejemplo.com')).toBe('otro');
  });

  it('LinkedIn: perfil con titular y empresa', () => {
    const doc = page('https://www.linkedin.com/in/clark/', `<main><section><h1>CLARK KENT</h1><div class="text-body-medium break-words">Gerente Comercial en Daily Planet | Ventas B2B</div>
      <button aria-label="Current company: Daily Planet S.A.. Click to skip to experience card"></button></section></main>
      <div role="dialog"><textarea id="custom-message"></textarea></div>`);
    expect(detect(doc.querySelector('textarea')!)).toEqual({ nombre: 'Clark', apellido: 'Kent', cargo: 'Gerente Comercial', empresa: 'Daily Planet S.A.' });
  });

  it('LinkedIn: burbuja de mensajes', () => {
    const doc = page('https://www.linkedin.com/feed/', `<div class="msg-overlay-conversation-bubble"><h2 class="msg-overlay-bubble-header__title"><a>Lois Lane</a></h2><div contenteditable="true" id="m"></div></div>`);
    expect(detect(doc.getElementById('m')!)).toMatchObject({ nombre: 'Lois', apellido: 'Lane' });
  });

  it('Gmail: destinatario del borrador, o quien escribió el último mensaje', () => {
    const doc = page('https://mail.google.com/mail/u/0/', `<div role="dialog"><span email="jp@acme.com" name="Juan Pérez">Juan</span><div contenteditable="true" id="m"></div></div>`);
    expect(detect(doc.getElementById('m')!)).toMatchObject({ nombre: 'Juan', apellido: 'Pérez' });
    const reply = page('https://mail.google.com/mail/u/0/', `<h3><span class="gD" email="a@b.com" name="Ana Gómez">Ana</span></h3><div class="M9"><div contenteditable="true" id="m"></div></div>`);
    expect(detect(reply.getElementById('m')!)).toMatchObject({ nombre: 'Ana', apellido: 'Gómez' });
  });

  it('WhatsApp: nombre del chat (un número no es nombre)', () => {
    const doc = page('https://web.whatsapp.com/', `<div id="main"><header><span dir="auto" title="Pablo Gómez">Pablo Gómez</span></header><footer><div contenteditable="true" id="m"></div></footer></div>`);
    expect(detect(doc.getElementById('m')!)).toMatchObject({ nombre: 'Pablo', apellido: 'Gómez' });
    doc.querySelector('span')!.setAttribute('title', '+54 9 11 4444-5555');
    expect(detect(doc.getElementById('m')!).nombre).toBe('');
  });
});

describe('panel de plantillas en el campo', () => {
  const memory = (data: Record<string, unknown>) => ({
    data,
    async get(k: string) {
      return { [k]: data[k] };
    },
    async set(items: Record<string, unknown>) {
      Object.assign(data, items);
    },
  });
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it('pega en un textarea donde estaba el cursor', () => {
    const ta = document.createElement('textarea');
    ta.value = 'AB';
    document.body.append(ta);
    insertText(ta, { start: 1, end: 1 }, 'xyz');
    expect(ta.value).toBe('AxyzB');
    ta.remove();
  });

  it('abre con el botón, completa el nombre y pega la plantilla elegida', async () => {
    document.body.innerHTML = '<textarea id="t" style="width:300px;height:80px"></textarea>';
    const ta = document.getElementById('t') as HTMLTextAreaElement;
    ta.getBoundingClientRect = () => ({ left: 0, top: 0, right: 300, bottom: 80, width: 300, height: 80, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const area = memory({ plantillas: { items: [t('a', 'Saludo', 'Hola {{nombre|amigo}}, ¿cómo estás?', 'Ventas'), t('b', 'Otra', 'Chau')] } });
    let opened = 0;
    const ui = startTemplates(document, { storage: area, openManager: () => opened++, now: () => lunes });
    ta.focus();
    ta.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await flush();
    const shadow = document.querySelector('corrector-plus-plantillas')!.shadowRoot!;
    const button = shadow.querySelector('.boton') as HTMLButtonElement;
    expect(button.hidden).toBe(false);
    button.click();
    await flush();
    await flush();
    const items = [...shadow.querySelectorAll('.item')];
    expect(items.map((i) => i.querySelector('b')!.textContent)).toEqual(['Otra', 'Saludo']);
    expect(items[1]!.querySelector('.vista')!.textContent).toBe('Hola amigo, ¿cómo estás?');
    // Sin nadie reconocible en la página no hay a quién guardarle los datos.
    expect((shadow.querySelector('.guardar-fila') as HTMLElement).hidden).toBe(true);
    const nombre = shadow.querySelector('.para-nombre') as HTMLInputElement;
    nombre.value = 'Clark';
    nombre.dispatchEvent(new Event('input'));
    const q = shadow.querySelector('.q') as HTMLInputElement;
    q.value = 'salu';
    q.dispatchEvent(new Event('input'));
    expect(shadow.querySelectorAll('.item').length).toBe(1);
    (shadow.querySelector('.item') as HTMLElement).click();
    await flush();
    expect(ta.value).toBe('Hola Clark, ¿cómo estás?');
    expect(shadow.querySelector('.panel')).toBeNull();
    expect((area.data.plantillasUso as Record<string, { n: number }>).a!.n).toBe(1);
    expect(opened).toBe(0);
    ui.stop();
  });

  it('no aparece en los sitios de «Sitios donde no usar plantillas»', async () => {
    document.body.innerHTML = '<textarea id="t"></textarea>';
    const ta = document.getElementById('t')!;
    const shown = async (off: string[]) => {
      const ui = startTemplates(document, { storage: memory({ plantillasSitiosApagados: off }), openManager() {} });
      ta.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush();
      await flush();
      const b = document.querySelector('corrector-plus-plantillas')?.shadowRoot?.querySelector('.boton') as HTMLButtonElement | undefined;
      const visible = !!b && !b.hidden;
      ui.stop();
      return visible;
    };
    expect(location.hostname).toBe('localhost');
    expect(await shown(['localhost'])).toBe(false);
    expect(await shown(['ejemplo.com'])).toBe(true);
  });

  it('respeta «nunca» y «solo LinkedIn, Gmail y WhatsApp»', async () => {
    document.body.innerHTML = '<textarea id="t"></textarea>';
    const ta = document.getElementById('t')!;
    for (const mode of ['nunca', 'principales', { otros: false }]) {
      const ui = startTemplates(document, { storage: memory({ plantillasBoton: mode }), openManager() {} });
      ta.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush();
      const b = document.querySelector('corrector-plus-plantillas')?.shadowRoot?.querySelector('.boton') as HTMLButtonElement | undefined;
      expect(!b || b.hidden).toBe(true);
      ui.stop();
    }
  });
});
