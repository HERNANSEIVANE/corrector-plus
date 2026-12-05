// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { contactKey, lookup, mergeContact, parseAccounts, parseAgendaName, parseBook, parseSaved, phoneKey } from '../src/contactos';
import { personToEntry } from '../src/google';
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

describe('contactos de Google (varias cuentas)', () => {
  const p1 = personToEntry({
    names: [{ displayName: 'Gaston Ferretti - Socio - Ferretti ABC - UNEPP - PYMES' }],
    emailAddresses: [{ value: 'Gaston@Ferretti.com' }],
    phoneNumbers: [{ value: '11 5555-1234', canonicalForm: '+5491155551234' }],
  })!;
  const p2 = personToEntry({
    names: [{ unstructuredName: 'Lucía Martínez', displayName: 'Lucía Martínez' }],
    organizations: [{ name: 'Tecno SRL', title: 'Gerente Comercial' }],
    emailAddresses: [{ value: 'lucia@tecno.com' }, { value: 'lu@gmail.com' }],
    phoneNumbers: [{ value: '011 15 4444-5678' }],
  })!;
  const raw = { cuentas: { 'a@gmail.com': { imported: 1, items: [p1] }, 'b@empresa.com': { imported: 2, items: [p2], error: 'x' }, malo: 5 } };

  it('convierte las personas de Google y descarta las sin nombre', () => {
    expect(phoneKey('+54 9 11 5555-1234')).toBe('1155551234');
    expect(phoneKey('011 15 4444-5678')).toBe('1144445678');
    expect(p1).toEqual({ n: 'Gaston Ferretti - Socio - Ferretti ABC - UNEPP - PYMES', t: '', e: '', ph: ['1155551234'], em: ['gaston@ferretti.com'] });
    expect(p2).toEqual({ n: 'Lucía Martínez', t: 'Gerente Comercial', e: 'Tecno SRL', ph: ['1144445678'], em: ['lucia@tecno.com', 'lu@gmail.com'] });
    expect(personToEntry({ emailAddresses: [{ value: 'x@y.com' }] })).toBeNull();
  });

  it('lee las cuentas y junta sus contactos', () => {
    const acc = parseAccounts(raw);
    expect(Object.keys(acc)).toEqual(['a@gmail.com', 'b@empresa.com']);
    expect(acc['b@empresa.com']!.error).toBe('x');
    expect(parseAccounts('basura')).toEqual({});
    expect(parseBook(raw)!.items).toHaveLength(2);
    expect(parseBook({ cuentas: {} })).toBeNull();
  });

  it('busca por email, teléfono o nombre en todas las cuentas', () => {
    const b = parseBook(raw);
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

describe('contactos corregidos y guardados', () => {
  it('la clave es el email, si no el teléfono, si no el nombre', () => {
    expect(contactKey({ email: 'Lu@Gmail.com', phone: '1155551234', name: 'Lu' })).toBe('email:lu@gmail.com');
    expect(contactKey({ phone: '+54 9 11 5555-1234', name: 'x' })).toBe('tel:1155551234');
    expect(contactKey({ name: 'Ventas  TÁCTICA' })).toBe('nombre:ventas tactica');
    expect(contactKey({})).toBeNull();
  });
  it('lee lo guardado y descarta basura', () => {
    expect(parseSaved({ 'tel:1': { nombre: 'Ariel', apellido: 'Bruno', cargo: 3 }, malo: null })).toEqual({ 'tel:1': { nombre: 'Ariel', apellido: 'Bruno', cargo: '', empresa: '' } });
    expect(parseSaved('x')).toEqual({});
  });
});
