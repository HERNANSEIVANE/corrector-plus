// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cornerSpot } from '../src/corner';

const rect = (left: number, top: number, right: number, bottom: number) =>
  ({ left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top, toJSON() {} }) as DOMRect;

describe('contador y botón de plantillas en la esquina', () => {
  afterEach(() => {
    delete (Range.prototype as unknown as { getClientRects?: unknown }).getClientRects;
  });

  const field = (textRight: number, top = 100) => {
    document.body.innerHTML = '<div contenteditable="true" id="f">hola</div>';
    const el = document.getElementById('f')!;
    el.getBoundingClientRect = () => rect(0, top, 500, top + 30);
    // jsdom no mide el texto: se simula dónde cae.
    (Range.prototype as unknown as { getClientRects?: () => DOMRect[] }).getClientRects = () => [rect(4, top + 6, textRight, top + 24)];
    return el;
  };

  it('si el texto no llega a la esquina, quedan adentro del campo', () => {
    const s = cornerSpot(field(200));
    expect(s.outside).toBe(false);
    expect(s.right).toBe(494);
    expect(s.top).toBeGreaterThanOrEqual(100);
  });

  it('si el texto llega a la esquina (campo de una línea, como X), se corren abajo del campo', () => {
    const s = cornerSpot(field(480));
    expect(s.outside).toBe(true);
    expect(s.top).toBe(134);
  });

  it('sin lugar abajo, van arriba del campo', () => {
    const s = cornerSpot(field(480, window.innerHeight - 30));
    expect(s.outside).toBe(true);
    expect(s.top).toBe(window.innerHeight - 30 - 22 - 4);
  });

  const docsTitle = () => {
    document.body.innerHTML = '<input id="t" value="La"><div role="menubar" id="m"><span role="menuitem" id="a">Archivo</span></div>';
    const el = document.getElementById('t')!;
    el.getBoundingClientRect = () => rect(64, 8, 159, 35);
    return el;
  };

  it('en un campo angosto de una línea (nombre del archivo en Docs) no van adentro', () => {
    const el = docsTitle();
    const s = cornerSpot(el);
    expect(s.outside).toBe(true);
  });

  it('si afuera tapan un menú y arriba no hay lugar, no se muestran', () => {
    const el = docsTitle();
    const item = document.getElementById('a')!;
    (document as unknown as { elementsFromPoint: (x: number, y: number) => Element[] }).elementsFromPoint = () => [item, document.body];
    try {
      expect(cornerSpot(el).hidden).toBe(true);
    } finally {
      delete (document as unknown as { elementsFromPoint?: unknown }).elementsFromPoint;
    }
  });

  // WhatsApp: el campo está pegado abajo y arriba están los mensajes.
  const chat = (busyFrom: number, control = false) => {
    const el = field(480, window.innerHeight - 30);
    const msg = document.createElement(control ? 'button' : 'span');
    msg.textContent = 'el último mensaje';
    document.body.append(msg);
    (Range.prototype as unknown as { getClientRects?: () => DOMRect[] }).getClientRects = function (this: Range) {
      return msg.contains(this.startContainer) ? [rect(busyFrom, window.innerHeight - 70, 500, window.innerHeight - 34)] : [rect(4, window.innerHeight - 24, 480, window.innerHeight - 6)];
    };
    (document as unknown as { elementsFromPoint: (x: number, y: number) => Element[] }).elementsFromPoint = (x) => (x >= busyFrom ? [msg, document.body] : [document.body]);
    return el;
  };
  const done = () => delete (document as unknown as { elementsFromPoint?: unknown }).elementsFromPoint;

  it('si arriba hay un mensaje, se corren al costado en vez de esconderse', () => {
    try {
      const s = cornerSpot(chat(300));
      expect(s.hidden).toBeFalsy();
      expect(s.right).toBeLessThanOrEqual(303);
      expect(s.top).toBe(window.innerHeight - 30 - 22 - 4);
    } finally {
      done();
    }
  });

  it('si todo el borde es texto, se ven igual; si son botones, no los tapan', () => {
    try {
      expect(cornerSpot(chat(0)).hidden).toBeFalsy();
      expect(cornerSpot(chat(0, true)).hidden).toBe(true);
    } finally {
      done();
    }
  });

  it('si abajo está libre, van abajo', () => {
    const el = docsTitle();
    (document as unknown as { elementsFromPoint: (x: number, y: number) => Element[] }).elementsFromPoint = () => [document.body];
    try {
      const s = cornerSpot(el);
      expect(s.hidden).toBeFalsy();
      expect(s.top).toBe(39);
    } finally {
      delete (document as unknown as { elementsFromPoint?: unknown }).elementsFromPoint;
    }
  });
});
