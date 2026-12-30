// Pegar un link o un texto en la configuración y elegir ahí qué hacer: «Traducir y revisar» se abre con todo
// elegido y arranca. Acá están también las funciones y opciones que comparten las dos páginas.
import { FIX_MODES } from './corregir';
import { statusOf } from './hilos';
import type { Tone } from './ia';
import { asUrl, TRANSLATE_LANGS } from './textos';

export type Mode = 'traducir' | 'resumir' | 'parafrasear' | 'reformular' | 'corregir' | 'errores' | 'sentido';
/** Función, nombre en la lista y texto del botón. */
export const MODES: Array<[Mode, string, string]> = [
  ['traducir', 'Traducir', 'Traducir'],
  ['resumir', 'Resumir', 'Resumir'],
  ['parafrasear', 'Parafrasear', 'Parafrasear'],
  ['reformular', 'Reformular', 'Reformular'],
  ['corregir', 'Corregir todo', 'Corregir todo'],
  ['errores', 'Revisar errores', 'Revisar errores'],
  ['sentido', 'Revisar sentido', 'Revisar el sentido'],
];
export const isMode = (v: unknown): v is Mode => MODES.some(([m]) => m === v);
export const TONES: Array<[Tone, string]> = [
  ['natural', 'Más natural'],
  ['formal', 'Más formal'],
  ['claro', 'Más claro y simple'],
];
export const FIX_CHOICES: Array<[string, string]> = FIX_MODES.map(([m]) => [m, m === 'corregir' ? 'Solo corregir los errores' : 'Corregir y que se entienda']);
export const LENGTHS: Array<[string, string]> = [['breve', 'Breve'], ['detallado', 'Detallado']];
export const THREAD_PARTS: Array<[string, string]> = [['autor', 'Solo el autor'], ['respuestas', 'El autor y las respuestas']];

export type Choices = { hilo?: string; idioma?: string; largo?: string; tono?: string; ia?: boolean; imagenes?: boolean; correccion?: string };
export type ToolRequest = { texto: string; modo: Mode; opciones: Choices; ejecutar: true };

/** El link de una publicación de X, si lo pegado es solo eso. */
export const threadLink = (text: string) => (asUrl(text) ? statusOf(text.trim()) : null);

export function select(doc: Document, id: string, label: string, options: ReadonlyArray<readonly [string, string, ...string[]]>): HTMLSelectElement {
  const el = doc.createElement('select');
  el.id = id;
  el.setAttribute('aria-label', label);
  for (const [value, textContent] of options) el.append(Object.assign(doc.createElement('option'), { value, textContent }));
  return el;
}

export function pasteSection(doc: Document, deps: { open(r: ToolRequest): Promise<void>; grant(url: URL): Promise<boolean> }): HTMLElement {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: object = {}, ...kids: Array<Node | string>) => {
    const el = Object.assign(doc.createElement(tag), props) as HTMLElementTagNameMap[K];
    el.append(...kids);
    return el;
  };
  const input = make('textarea', { id: 'pegar-texto', rows: 2, placeholder: 'Pegá el link de un hilo de X, de una página web, o un texto' });
  input.setAttribute('aria-label', 'Link o texto');
  input.spellcheck = false;
  const mode = select(doc, 'pegar-modo', 'Qué hacer', MODES);
  const part = select(doc, 'pegar-hilo', 'Qué leer del hilo', THREAD_PARTS);
  const lang = select(doc, 'pegar-idioma', 'Idioma', TRANSLATE_LANGS);
  lang.value = 'es';
  const length = select(doc, 'pegar-largo', 'Largo del resumen', LENGTHS);
  const tone = select(doc, 'pegar-tono', 'Tono', TONES);
  const fix = select(doc, 'pegar-correccion', 'Cómo corregir', FIX_CHOICES);
  const ai = make('input', { type: 'checkbox', id: 'pegar-ia' });
  const images = make('input', { type: 'checkbox', id: 'pegar-imagenes', checked: true });
  const only = (el: HTMLElement, label: string) => make('label', {}, label, el);
  const partBox = only(part, 'Del hilo: ');
  const imagesBox = make('label', {}, images, ' Leer también las imágenes');
  const langBox = only(lang, 'En: ');
  const lengthBox = only(length, 'Largo: ');
  const toneBox = only(tone, 'Tono: ');
  const fixBox = only(fix, 'Cómo: ');
  const aiBox = make('label', {}, ai, ' También la redacción con IA (más lento)');
  const go = make('button', { type: 'button', id: 'pegar-aplicar', className: 'principal', textContent: 'Aplicar' });
  const note = make('p', { className: 'ayuda error', id: 'pegar-aviso' });
  note.setAttribute('aria-live', 'polite');

  const refresh = () => {
    note.textContent = '';
    partBox.hidden = !threadLink(input.value);
    imagesBox.hidden = partBox.hidden;
    langBox.hidden = mode.value !== 'traducir' && mode.value !== 'resumir';
    lengthBox.hidden = mode.value !== 'resumir';
    toneBox.hidden = mode.value !== 'parafrasear';
    fixBox.hidden = mode.value !== 'corregir';
    aiBox.hidden = mode.value !== 'errores';
  };
  input.addEventListener('input', refresh);
  mode.addEventListener('change', refresh);
  go.addEventListener('click', () => {
    void (async () => {
      const texto = input.value.trim();
      if (!texto) return void (note.textContent = 'Pegá un link o un texto primero.');
      // El permiso para leer una página se pide con este clic; los hilos se leen en la pestaña de X.
      const url = asUrl(texto);
      if (url && !threadLink(texto) && !(await deps.grant(url))) return void (note.textContent = 'Sin permiso para leer ese sitio. Tocá de nuevo y aceptá el permiso.');
      await deps.open({
        texto,
        modo: mode.value as Mode,
        opciones: { hilo: part.value, idioma: lang.value, largo: length.value, tono: tone.value, ia: ai.checked, imagenes: images.checked, correccion: fix.value },
        ejecutar: true,
      });
    })().catch((err: unknown) => void (note.textContent = `No se pudo abrir: ${err instanceof Error ? err.message : String(err)}.`));
  });
  refresh();
  return make('section', { id: 'pegar' },
    make('h2', { textContent: 'Pegar un link o un texto' }),
    input,
    make('div', { className: 'fila' }, mode, partBox, imagesBox, langBox, lengthBox, toneBox, fixBox, aiBox, go),
    note,
  );
}
