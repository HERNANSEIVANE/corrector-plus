// Dónde van el contador del corrector y el botón de plantillas: en la esquina de abajo a la derecha
// del campo, salvo que el texto llegue hasta ahí (campos de una línea, como el de X): entonces los
// dos se corren afuera del campo, justo abajo (o arriba si no hay lugar), para no tapar lo que se escribe.
export const CORNER_SIZE = 22;
// Ancho de la esquina que ocupan los dos (contador + botón de plantillas, con sus márgenes).
const ZONE_WIDTH = CORNER_SIZE * 2 + 18;

type Box = { left: number; top: number; right: number; bottom: number };
const hits = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// Rectángulos del texto del campo en la pantalla.
function textRects(host: Element): Box[] {
  const doc = host.ownerDocument;
  if (host instanceof HTMLTextAreaElement || host instanceof HTMLInputElement) {
    if (!host.value) return [];
    const win = doc.defaultView;
    if (!win) return [];
    // Copia invisible del campo, con la misma letra y el mismo ancho, para medir dónde cae el texto.
    const cs = win.getComputedStyle(host);
    const r = host.getBoundingClientRect();
    const mirror = doc.createElement('div');
    for (const p of ['font', 'letterSpacing', 'wordSpacing', 'lineHeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
      'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'textIndent', 'textTransform', 'tabSize'] as const) {
      mirror.style[p] = cs[p];
    }
    Object.assign(mirror.style, {
      position: 'fixed', visibility: 'hidden', pointerEvents: 'none', boxSizing: 'border-box', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`,
      whiteSpace: host instanceof HTMLInputElement ? 'pre' : 'pre-wrap', overflowWrap: 'break-word', borderStyle: 'solid', overflow: 'hidden',
    } satisfies Partial<CSSStyleDeclaration>);
    const span = doc.createElement('span');
    span.textContent = host.value;
    mirror.append(span);
    doc.body.append(mirror);
    const dx = -host.scrollLeft;
    const dy = -host.scrollTop;
    const out = [...span.getClientRects()].map((x) => ({ left: x.left + dx, right: x.right + dx, top: x.top + dy, bottom: x.bottom + dy }));
    mirror.remove();
    return out;
  }
  const range = doc.createRange();
  range.selectNodeContents(host);
  return [...range.getClientRects()];
}

// Posición de la fila (contador a la derecha, botón de plantillas a su izquierda) para un campo.
// outside: si quedó afuera del campo porque el texto llegaba a la esquina.
export function cornerSpot(host: Element): { right: number; top: number; outside: boolean } {
  const r = host.getBoundingClientRect();
  const inset = r.height < CORNER_SIZE + 8 ? (r.height - CORNER_SIZE) / 2 : 6;
  const inside = { right: r.right - 6, top: r.bottom - CORNER_SIZE - inset };
  const zone = { left: inside.right - ZONE_WIDTH, right: inside.right, top: inside.top, bottom: inside.top + CORNER_SIZE };
  let covered = false;
  try {
    covered = textRects(host).some((t) => t.right > t.left && hits(t, zone));
  } catch {
    covered = false;
  }
  if (!covered) return { ...inside, outside: false };
  const vh = host.ownerDocument.defaultView?.innerHeight ?? Infinity;
  const below = r.bottom + 4;
  const top = below + CORNER_SIZE <= vh ? below : Math.max(0, r.top - CORNER_SIZE - 4);
  return { right: r.right - 2, top, outside: true };
}
