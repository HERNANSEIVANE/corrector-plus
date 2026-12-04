// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { lookup, mergeContact, parseAgendaName, parseCsv, parseGoogleContacts, phoneKey } from '../src/contactos';
import { detect } from '../src/contacto';

describe('nombres agendados', () => {
  it('Nombre Apellido - Cargo - Empresa - UNEPP - PYMES', () => {
    expect(parseAgendaName('Gaston Ferretti - Socio - Ferretti ABC - UNEPP - PYMES')).toEqual({ nombre: 'Gaston', apellido: 'Ferretti', cargo: 'Socio', empresa: 'Ferretti ABC' });
    expect(parseAgendaName('Ana Gómez - Metalúrgica Sur - UNEPP - PYMES')).toEqual({ nombre: 'Ana', apellido: 'Gómez', cargo: '', empresa: 'Metalúrgica Sur' });
    expect(parseAgendaName('Ana Gómez - Gerente General')).toEqual({ nombre: 'Ana', apellido: 'Gómez', cargo: 'Gerente General', empresa: '' });
    expect(parseAgendaName('Pablo Díaz - UNEPP - PYMES')).toEqual({ nombre: 'Pablo', apellido: 'Díaz', cargo: '', empresa: '' });
  });
  it('clientes: fecha - EMPRESA - Nombre - Cargo - CLIENTE Argentina', () => {
    expect(parseAgendaName('12/03/2021 - ACME SA - Juan Pérez - Dueño - CLIENTE Argentina')).toEqual({ nombre: 'Juan', apellido: 'Pérez', cargo: 'Dueño', empresa: 'ACME SA' });
    expect(parseAgendaName('SinAbono - ACME SA - Juan Pérez - CLIENTE Argentina')).toEqual({ nombre: 'Juan', apellido: 'Pérez', cargo: '', empresa: 'ACME SA' });
  });
  it('un nombre común sigue igual', () => {
    expect(parseAgendaName('María José Fernández-Ruiz')).toEqual({ nombre: 'María', apellido: 'José Fernández-Ruiz', cargo: '', empresa: '' });
  });
});

describe('contactos de Google (CSV)', () => {
  const csv = [
    'First Name,Middle Name,Last Name,Organization Name,Organization Title,E-mail 1 - Label,E-mail 1 - Value,Phone 1 - Label,Phone 1 - Value,Phone 2 - Value',
    '"Gaston Ferretti - Socio - Ferretti ABC - UNEPP - PYMES",,,,,* Other,gaston@ferretti.com,Mobile,+54 9 11 5555-1234,',
    'Lucía,,Martínez,Tecno SRL,Gerente Comercial,,lucia@tecno.com ::: lu@gmail.com,Mobile,011 15 4444-5678,"+54 9 351 222-3333"',
    ',,,,,,,,,',
  ].join('\r\n');

  it('lee el CSV con comillas, varios emails y teléfonos', () => {
    expect(parseCsv('a,"b ""c"", d"\nx,y')).toEqual([['a', 'b "c", d'], ['x', 'y']]);
    expect(phoneKey('+54 9 11 5555-1234')).toBe('1155551234');
    expect(phoneKey('011 15 4444-5678')).toBe('1144445678');
    const b = parseGoogleContacts(csv, 1);
    expect(b.items).toEqual([
      { n: 'Gaston Ferretti - Socio - Ferretti ABC - UNEPP - PYMES', t: '', e: '', ph: ['1155551234'], em: ['gaston@ferretti.com'] },
      { n: 'Lucía Martínez', t: 'Gerente Comercial', e: 'Tecno SRL', ph: ['1144445678', '5193512223333'.slice(-10)], em: ['lucia@tecno.com', 'lu@gmail.com'] },
    ]);
    expect(() => parseGoogleContacts('foo,bar\n1,2')).toThrow(/Google Contacts/);
  });

  it('busca por email, teléfono o nombre', () => {
    const b = parseGoogleContacts(csv, 1);
    expect(lookup(b, { phone: '+54 9 11 5555 1234' })).toEqual({ nombre: 'Gaston', apellido: 'Ferretti', cargo: 'Socio', empresa: 'Ferretti ABC' });
    expect(lookup(b, { email: 'LU@gmail.com' })).toEqual({ nombre: 'Lucía', apellido: 'Martínez', cargo: 'Gerente Comercial', empresa: 'Tecno SRL' });
    expect(lookup(b, { name: 'Lucia Martinez' })?.empresa).toBe('Tecno SRL');
    expect(lookup(b, { name: 'Otro' })).toBeNull();
    expect(lookup(null, { name: 'x' })).toBeNull();
    expect(mergeContact({ nombre: 'Lu', apellido: '', cargo: '', empresa: '' }, lookup(b, { email: 'lu@gmail.com' }))).toEqual({ nombre: 'Lu', apellido: 'Martínez', cargo: 'Gerente Comercial', empresa: 'Tecno SRL' });
  });
});

describe('WhatsApp con nombres agendados', () => {
  const wa = (title: string) => {
    const doc = document.implementation.createHTMLDocument('x');
    doc.body.innerHTML = `<div id="main"><header><span dir="auto" title="${title}">${title}</span></header><div contenteditable="true" id="m"></div></div>`;
    return detect(doc.getElementById('m')!, { hostname: 'web.whatsapp.com', pathname: '/' });
  };
  it('separa nombre, cargo y empresa; un número queda como clave para buscar', () => {
    expect(wa('Gaston Ferretti - Socio - Ferretti Abc - UNEPP - PYMES').contact).toEqual({ nombre: 'Gaston', apellido: 'Ferretti', cargo: 'Socio', empresa: 'Ferretti Abc' });
    expect(wa('+54 9 11 5555-1234')).toEqual({ contact: { nombre: '', apellido: '', cargo: '', empresa: '' }, keys: { phone: '+54 9 11 5555-1234' } });
  });
});
