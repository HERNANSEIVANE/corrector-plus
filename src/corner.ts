// Dónde van el contador del corrector y el botón de plantillas: en la esquina de abajo a la derecha
// del campo, salvo que el texto llegue hasta ahí (campos de una línea, como el de X): entonces los
// dos se corren afuera del campo, justo abajo (o arriba si no hay lugar), para no tapar lo que se escribe.
// En un campo angosto de una línea (el nombre del archivo en Google Docs) no hay esquina libre: van afuera.
// Afuera, donde no tapen botones, menús ni texto de la página: si justo ahí hay algo (en WhatsApp, el último
// mensaje), se corren hacia la izquierda por el borde del campo hasta un lugar libre.
export const CORNER_SIZE = 22;
// Ancho de la esquina que ocupan los dos (contador + botón de plantillas, con sus márgenes).
const ZONE_WIDTH = CORNER_SIZE * 2 + 18;

type Box = { left: number; top: number; right: number; bottom: number };
const hits = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// Rectángulos del texto del campo en la pantalla.
function textRects(host: Element, zone?: Box): Box[] {
  const doc = host.ownerDocument;
  if (host instanceof HTMLTextAreaElement || host instanceof HTMLInputElement) {
    if (!host.value) return [];
    const win = doc.defaultView;
    if (!win) return [];
    // Copia invisible del campo, con la misma letra y el mismo ancho, para medir dónde cae el texto.
    const cs = win.getComputedStyle(host);
    const r = host.getBoundingClientRect();
    const mirror = doc.createElement('div');
    // Letra por partes: el atajo «font» a veces viene vacío (el título de Google Docs) y se medía con otra letra.
    for (const p of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontVariant', 'fontStretch', 'letterSpacing', 'wordSpacing', 'lineHeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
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
  // Solo los textos: el rectángulo de un bloque (un div que ocupa todo el ancho) no es texto.
  const out: Box[] = [];
  const range = doc.createRange();
  // En un texto largo casi todos los párrafos están lejos de la esquina: se saltean enteros sin medir sus letras.
  const visit = (node: Node) => {
    for (let n = node.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) {
        if (!n.nodeValue?.trim()) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) out.push(r);
      } else if (n.nodeType === 1) {
        if (zone && n.firstChild) {
          const b = (n as Element).getBoundingClientRect();
          if ((b.width > 0 || b.height > 0) && !hits(b, zone) && (n as Element).scrollHeight <= (n as Element).clientHeight + 1) continue;
        }
        visit(n);
      }
    }
  };
  visit(host);
  return out;
}

// Dónde está el cursor, si está escribiendo en este campo (en editores como el de X el texto puede
// no medirse bien, pero el cursor sí).
function caretRect(host: Element): Box[] {
  const doc = host.ownerDocument;
  if (host instanceof HTMLTextAreaElement || host instanceof HTMLInputElement) return [];
  const root = host.getRootNode() as ShadowRoot & { getSelection?: () => Selection | null };
  const sel = root.getSelection?.() ?? doc.defaultView?.getSelection();
  if (!sel || !sel.rangeCount || !sel.focusNode || !host.contains(sel.focusNode)) return [];
  const r = doc.createRange();
  r.setStart(sel.focusNode, sel.focusOffset);
  r.collapse(true);
  const b = r.getBoundingClientRect();
  if (!b.height) return [];
  // El cursor es una línea finita: se le da el ancho de una letra.
  return [{ left: b.left - 2, right: b.right + 10, top: b.top, bottom: b.bottom }];
}

const OURS = '[data-correctorcillo], .correctorcillo-badge, .correctorcillo-panel, corrector-plus-plantillas';
const CONTROL = 'a[href], button, input, textarea, select, label, [role="button"], [role="menuitem"], [role="menu"], [role="menubar"], [role="tab"], [role="link"], [role="combobox"], [contenteditable=""], [contenteditable="true"]';

// ¿Qué hay de la página en ese lugar? Un control (o el campo mismo) no se tapa nunca; un texto, solo si no queda otra.
function occupied(doc: Document, host: Element, box: Box): 'control' | 'texto' | null {
  if (!doc.elementsFromPoint) return null;
  let text = false;
  const ys = [box.top + 3, (box.top + box.bottom) / 2, box.bottom - 3];
  const xs = [box.left + 3, (box.left + box.right) / 2, box.right - 3];
  for (const y of ys) {
    for (const x of xs) {
      const el = doc.elementsFromPoint(x, y).find((e) => !e.closest(OURS));
      if (!el || el === doc.body || el === doc.documentElement) continue;
      if (el === host || host.contains(el) || el.contains(host)) {
        if (el === host || host.contains(el)) return 'control';
        continue;
      }
      if (el.closest(CONTROL)) return 'control';
      // Texto propio del elemento que cae en el lugar.
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.nodeValue?.trim()) continue;
        const range = doc.createRange();
        range.selectNodeContents(n);
        if ([...range.getClientRects()].some((t) => hits(t, box))) text = true;
      }
    }
  }
  return text ? 'texto' : null;
}

// La parte del campo que se ve: un panel con scroll (como los comentarios de Docs) o la ventana pueden
// cortarlo, y los botones tienen que quedar en la parte visible, no afuera, encima de otra cosa.
export function visibleRect(host: Element): Box & { width: number; height: number } {
  const r = host.getBoundingClientRect();
  const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  const win = host.ownerDocument.defaultView;
  // Un campo fijo en la pantalla no lo corta el scroll de lo que lo contiene.
  const fixed = win?.getComputedStyle(host).position === 'fixed';
  for (let el: Element | null = host.parentElement ?? ((host.getRootNode() as ShadowRoot).host ?? null); el && win; el = el.parentElement ?? ((el.getRootNode() as ShadowRoot).host ?? null)) {
    if (fixed || el === host.ownerDocument.body || el === host.ownerDocument.documentElement) break;
    const cs = win.getComputedStyle(el);
    const clipX = cs.overflowX !== 'visible';
    const clipY = cs.overflowY !== 'visible';
    if (!clipX && !clipY) continue;
    const c = el.getBoundingClientRect();
    // Sin contar la barra de scroll.
    const right = c.left + el.clientLeft + (el.clientWidth || c.width);
    const bottom = c.top + el.clientTop + (el.clientHeight || c.height);
    if (clipX) {
      box.left = Math.max(box.left, c.left);
      box.right = Math.min(box.right, right);
    }
    if (clipY) {
      box.top = Math.max(box.top, c.top);
      box.bottom = Math.min(box.bottom, bottom);
    }
  }
  if (win) {
    box.right = Math.min(box.right, win.innerWidth);
    box.left = Math.max(box.left, 0);
  }
  // Si quedó en nada, la cuenta no aplica (algo posicionado aparte): se usa el campo entero.
  if (box.right - box.left < 1 || box.bottom - box.top < 1) return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  return { ...box, width: box.right - box.left, height: box.bottom - box.top };
}

// Posición de la fila (contador a la derecha, botón de plantillas a su izquierda) para un campo.
// outside: si quedó afuera del campo porque el texto llegaba a la esquina.
// hidden: no hay un lugar donde no tapen nada.
type Spot = { right: number; top: number; outside: boolean; hidden?: boolean };
// El contador y el botón de plantillas preguntan lo mismo en el mismo cuadro de pantalla: se mide una sola vez.
let memo: WeakMap<Element, Spot> | null = null;
export function cornerSpot(host: Element): Spot {
  const win = host.ownerDocument.defaultView;
  if (!win || typeof win.requestAnimationFrame !== 'function') return measureSpot(host);
  if (!memo) {
    memo = new WeakMap();
    win.requestAnimationFrame(() => {
      memo = null;
    });
  }
  let spot = memo.get(host);
  if (!spot) memo.set(host, (spot = measureSpot(host)));
  return spot;
}

export function measureSpot(host: Element): Spot {
  const r = visibleRect(host);
  const inset = r.height < CORNER_SIZE + 8 ? (r.height - CORNER_SIZE) / 2 : 6;
  const inside = { right: r.right - 6, top: r.bottom - CORNER_SIZE - inset };
  const zone = { left: inside.right - ZONE_WIDTH, right: inside.right, top: inside.top, bottom: inside.top + CORNER_SIZE };
  // Un poco más ancha que los botones: que se corran antes de que el texto los toque.
  const near = { ...zone, left: zone.left - 8 };
  // Angosto y de una línea: lo que se escriba va a llegar a la esquina.
  const narrow = r.width < ZONE_WIDTH * 3 && r.height < CORNER_SIZE * 2 + 8;
  let covered = narrow;
  try {
    covered ||= caretRect(host).some((t) => hits(t, near)) || textRects(host, near).some((t) => t.right > t.left && hits(t, near));
  } catch {
    covered = narrow;
  }
  if (!covered) return { ...inside, outside: false };
  const doc = host.ownerDocument;
  const vh = doc.defaultView?.innerHeight ?? Infinity;
  const right = r.right - 2;
  const spots = [r.bottom + 4, r.top - CORNER_SIZE - 4].filter((t) => t >= 0 && t + CORNER_SIZE <= vh);
  // Primero en la punta, abajo o arriba; después, corriéndose de a poco a la izquierda, sin salir del campo.
  let overText: Spot | null = null;
  for (let x = right; x === right || x - ZONE_WIDTH >= r.left; x -= CORNER_SIZE + 6) {
    for (const top of spots) {
      let busy: ReturnType<typeof occupied> = null;
      try {
        busy = occupied(doc, host, { left: x - ZONE_WIDTH, right: x, top, bottom: top + CORNER_SIZE });
      } catch {
        busy = null;
      }
      if (!busy) return { right: x, top, outside: true };
      if (busy === 'texto') overText ??= { right: x, top, outside: true };
    }
    if (narrow) break;
  }
  // Todo el borde con texto: mejor tapar un pedacito que dejar sin acceso a las correcciones.
  if (overText && !narrow) return overText;
  return { right, top: spots[0] ?? r.bottom + 4, outside: true, hidden: true };
}
