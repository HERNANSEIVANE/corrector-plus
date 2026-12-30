import { readField } from './field';
import { mapEditable, pointsForRange } from './offsets';
import { applySuggestion } from './replace';

// Sin at reemplaza la palabra marcada; con at inserta la sugerencia ahí (el ¿ o ¡ que falta).
export function replaceInField(host: Element, start: number, expected: string, suggestion: string, at?: number): boolean {
  const { text } = readField(host);
  const next = applySuggestion(text, start, expected, suggestion, at);
  if (!next) return false;
  const from = at ?? start;
  const to = at ?? start + expected.length;
  const word = next.text.slice(from, next.caret);

  return selectInField(host, from, to) && host.ownerDocument.execCommand('insertText', false, word);
}

export function selectInField(host: Element, from: number, to: number): boolean {
  if (host instanceof HTMLTextAreaElement || host instanceof HTMLInputElement) {
    host.focus();
    host.setSelectionRange(from, to);
    return true;
  }
  const pts = pointsForRange(mapEditable(host), from, to);
  if (!pts) return false;
  const doc = host.ownerDocument;
  const range = doc.createRange();
  range.setStart(pts.start.node, pts.start.offset);
  range.setEnd(pts.end.node, pts.end.offset);
  const root = host.getRootNode() as ShadowRoot & { getSelection?: () => Selection | null };
  const sel = root.getSelection?.() ?? doc.defaultView?.getSelection();
  if (!sel) return false;
  sel.removeAllRanges();
  sel.addRange(range);
  return true;
}
