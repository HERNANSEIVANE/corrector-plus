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
});
