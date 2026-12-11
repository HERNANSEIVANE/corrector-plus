// Página «Traducir y parafrasear»: textos largos o links, con la IA local de Chrome.
import { aiStatus, downloadModel, REWRITE_ERRORS, rewriteChecked, type AIGlobals, type Tone } from './ia';
import { AI_ENGINE_KEY, aiGlobalsFor, cleanChoice, QWEN_MODEL_KEY } from './ollama';
import { asUrl, decodeHtml, detectLanguage, extractReadable, joinPieces, langName, splitChunks, translateLong, TRANSLATE_ERRORS, TRANSLATE_LANGS, type TranslatorGlobals } from './textos';

import { TOOL_KEY } from './prefs';
import { ACCEPT } from './archivos';
export type Mode = 'traducir' | 'parafrasear';
export type ToolDeps = {
  storage: { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void>; remove?(key: string): Promise<void> };
  // Palabras inventadas según el corrector (para que el parafraseo no las muestre).
  invented(text: string, base: string): Promise<string[]>;
  // Pide permiso para leer ese sitio y trae la página.
  fetchPage(url: URL): Promise<{ bytes: Uint8Array; contentType: string | null } | 'sin-permiso'>;
  copy(text: string): Promise<void>;
  // Abrir un archivo (PDF, Word, texto…) y guardar el resultado como PDF.
  readFile(file: File): Promise<{ text: string; name: string }>;
  exportPdf(text: string, fileName: string): Promise<void>;
  g?: AIGlobals & TranslatorGlobals;
  hash?: string;
};

type Props = Record<string, unknown>;
function h<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, props: Props = {}, ...kids: Array<Node | string>): HTMLElementTagNameMap[K] {
  const el = doc.createElement(tag);
  for (const [k, v] of Object.entries(props)) (el as unknown as Props)[k] = v;
  el.append(...kids);
  return el;
}

const TONES: Array<[Tone, string]> = [
  ['natural', 'Más natural'],
  ['formal', 'Más formal'],
  ['claro', 'Más claro y simple'],
];

export async function startTools(doc: Document, deps: ToolDeps): Promise<void> {
  const g = deps.g ?? (globalThis as AIGlobals & TranslatorGlobals);
  const H = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Array<Node | string>) => h(doc, tag, props, ...kids);

  let mode: Mode = deps.hash === '#parafrasear' ? 'parafrasear' : 'traducir';
  const tabT = H('button', { type: 'button', id: 'modo-traducir', textContent: 'Traducir' });
  const tabP = H('button', { type: 'button', id: 'modo-parafrasear', textContent: 'Parafrasear' });

  const input = H('textarea', { id: 'entrada', rows: 12, placeholder: 'Pegá acá el texto (puede ser largo), un link a una página web (https://…) o abrí un archivo PDF, Word o TXT.' });
  input.setAttribute('aria-label', 'Texto o link');
  input.spellcheck = false;
  const count = H('span', { className: 'ayuda', id: 'contador' });
  const fetchBtn = H('button', { type: 'button', id: 'traer', textContent: '🔗 Traer el texto del link', hidden: true });

  const from = H('select', { id: 'de' });
  from.append(H('option', { value: 'auto', textContent: 'Detectar idioma' }));
  const to = H('select', { id: 'a' });
  for (const [c, n] of TRANSLATE_LANGS) {
    from.append(H('option', { value: c, textContent: n }));
    to.append(H('option', { value: c, textContent: n }));
  }
  from.setAttribute('aria-label', 'Idioma del texto');
  to.setAttribute('aria-label', 'Traducir a');
  const swap = H('button', { type: 'button', id: 'invertir', textContent: '⇄', title: 'Invertir idiomas' });
  const tone = H('select', { id: 'tono' });
  for (const [t, n] of TONES) tone.append(H('option', { value: t, textContent: n }));
  tone.setAttribute('aria-label', 'Tono');

  const transRow = H('div', { className: 'fila', id: 'fila-traducir' }, 'De ', from, swap, ' a ', to);
  const paraRow = H('div', { className: 'fila', id: 'fila-parafrasear' }, 'Tono: ', tone);
  const run = H('button', { type: 'button', id: 'ejecutar', className: 'principal' });
  const stop = H('button', { type: 'button', id: 'detener', textContent: 'Detener', hidden: true });
  const status = H('p', { className: 'estado', id: 'estado', role: 'status' });
  const output = H('textarea', { id: 'salida', rows: 14, placeholder: 'Acá aparece el resultado.' });
  output.setAttribute('aria-label', 'Resultado');
  const copyBtn = H('button', { type: 'button', id: 'copiar', textContent: 'Copiar resultado' });
  const pdfBtn = H('button', { type: 'button', id: 'exportar-pdf', textContent: '📄 Exportar a PDF' });
  const fileInput = H('input', { type: 'file', id: 'archivo', accept: ACCEPT, hidden: true });
  const fileBtn = H('button', { type: 'button', id: 'abrir-archivo', textContent: '📂 Abrir archivo (PDF, Word, TXT…)' });
  fileInput.setAttribute('aria-label', 'Archivo para abrir');
  let sourceName = '';
  const useBtn = H('button', { type: 'button', id: 'usar', textContent: 'Usar como texto nuevo' });

  const setStatus = (text: string, error = false) => {
    status.textContent = text;
    status.classList.toggle('error', error);
  };

  const refreshMode = () => {
    tabT.classList.toggle('activo', mode === 'traducir');
    tabP.classList.toggle('activo', mode === 'parafrasear');
    tabT.setAttribute('aria-pressed', String(mode === 'traducir'));
    tabP.setAttribute('aria-pressed', String(mode === 'parafrasear'));
    transRow.hidden = mode !== 'traducir';
    paraRow.hidden = mode !== 'parafrasear';
    run.textContent = mode === 'traducir' ? 'Traducir' : 'Parafrasear';
  };
  const refreshInput = () => {
    const url = asUrl(input.value);
    fetchBtn.hidden = !url;
    const n = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
    count.textContent = url ? 'Link detectado: traé el texto de la página o tocá directamente el botón de abajo.' : n ? `${n} palabras · ${input.value.length} caracteres` : '';
  };
  tabT.addEventListener('click', () => ((mode = 'traducir'), refreshMode()));
  tabP.addEventListener('click', () => ((mode = 'parafrasear'), refreshMode()));
  input.addEventListener('input', refreshInput);
  swap.addEventListener('click', () => {
    if (from.value === 'auto') return;
    [from.value, to.value] = [to.value, from.value];
  });

  // Destino por defecto: español (o inglés si el texto ya está en español).
  to.value = 'es';

  async function loadLink(): Promise<boolean> {
    const url = asUrl(input.value);
    if (!url) return true;
    setStatus('Trayendo el texto de la página…');
    try {
      const res = await deps.fetchPage(url);
      if (res === 'sin-permiso') {
        setStatus('Sin permiso para leer ese sitio. Tocá de nuevo y aceptá el permiso para leerlo.', true);
        return false;
      }
      const html = decodeHtml(res.bytes, res.contentType);
      const page = new DOMParser().parseFromString(html, 'text/html');
      const { text } = extractReadable(page);
      if (!text.trim()) {
        setStatus('No encontré texto en esa página (puede que se arme con JavaScript o pida iniciar sesión). Copiá el texto y pegalo.', true);
        return false;
      }
      input.value = text;
      refreshInput();
      setStatus(`Listo: traje ${text.split(/\s+/).length} palabras de ${url.hostname}.`);
      return true;
    } catch (err) {
      setStatus(`No pude traer la página: ${err instanceof Error ? err.message : String(err)}. Copiá el texto y pegalo.`, true);
      return false;
    }
  }
  fetchBtn.addEventListener('click', () => void loadLink());

  let signal = { aborted: false };
  const busy = (on: boolean) => {
    run.disabled = on;
    stop.hidden = !on;
    fetchBtn.disabled = on;
  };
  stop.addEventListener('click', () => (signal.aborted = true));

  async function translate(text: string) {
    const res = await translateLong(text, {
      from: from.value,
      to: to.value,
      g,
      allowDownload: true,
      signal,
      onDownload: (pct) => setStatus(`Chrome está bajando el idioma… ${pct}%`),
      onProgress: (done, total, partial) => {
        output.value = partial;
        setStatus(total > 1 ? `Traduciendo… parte ${done} de ${total}` : 'Traduciendo…');
      },
    });
    if (res.ok) {
      output.value = res.text;
      setStatus(`Traducido de ${langName(res.from)} a ${langName(to.value)}.`);
    } else setStatus(TRANSLATE_ERRORS[res.error] + (res.detail ? ` (${res.detail})` : ''), res.error !== 'cancelado');
  }

  async function paraphrase(text: string) {
    // Qwen local si se eligió en las opciones (con la IA de Chrome de respaldo).
    const choice = cleanChoice({ ...(await deps.storage.get(AI_ENGINE_KEY)), ...(await deps.storage.get(QWEN_MODEL_KEY)) });
    const ai = aiGlobalsFor(choice, g);
    const st = await aiStatus(ai);
    if (st === 'sin-ia' || st === 'unavailable') return setStatus(REWRITE_ERRORS['sin-ia'], true);
    if (st !== 'available') {
      setStatus('Chrome está bajando el modelo de IA (una sola vez)…');
      await downloadModel((pct) => setStatus(`Chrome está bajando el modelo de IA… ${pct}%`), ai);
    }
    const lang = (await detectLanguage(text, g).catch(() => null)) ?? 'es';
    const checkable = lang === 'es' || lang === 'en' || lang === 'pt';
    const pieces = splitChunks(text, 1200);
    const bodies: string[] = [];
    let kept = 0;
    for (let i = 0; i < pieces.length; i++) {
      if (signal.aborted) return setStatus('Parafraseo detenido.');
      const body = pieces[i]!.body;
      if (!body.trim() || body.trim().split(/\s+/).length < 3) {
        bodies.push(body);
        continue;
      }
      setStatus(pieces.length > 1 ? `Parafraseando… parte ${i + 1} de ${pieces.length}` : 'Parafraseando…');
      const res = await rewriteChecked(body, tone.value as Tone, lang, (out) => (checkable ? deps.invented(out, lang) : []), ai, 2);
      if (res.ok) bodies.push(res.text);
      else if (res.error === 'inventa') {
        bodies.push(body);
        kept++;
      } else return setStatus(REWRITE_ERRORS[res.error] + (res.detail ? ` (${res.detail})` : ''), true);
      output.value = joinPieces(pieces.slice(0, i + 1), bodies);
    }
    output.value = joinPieces(pieces, bodies);
    setStatus(kept ? `Listo. ${kept} ${kept === 1 ? 'parte quedó' : 'partes quedaron'} como estaban porque la IA inventaba palabras.` : 'Listo.');
  }

  run.addEventListener('click', () => {
    void (async () => {
      signal = { aborted: false };
      busy(true);
      try {
        if (asUrl(input.value) && !(await loadLink())) return;
        const text = input.value;
        if (!text.trim()) return setStatus('Pegá un texto o un link primero.', true);
        output.value = '';
        await (mode === 'traducir' ? translate(text) : paraphrase(text));
      } finally {
        busy(false);
      }
    })();
  });
  // Archivos: con el botón o arrastrándolos sobre el cuadro de texto.
  async function openFile(file: File) {
    setStatus(`Leyendo «${file.name}»…`);
    try {
      const { text, name } = await deps.readFile(file);
      if (!text.trim()) return setStatus(`No encontré texto en «${name}». Si es un PDF escaneado (una foto), no tiene texto para leer.`, true);
      input.value = text;
      sourceName = name;
      output.value = '';
      refreshInput();
      setStatus(`Abierto «${name}»: ${text.trim().split(/\s+/).length} palabras.`);
    } catch (err) {
      setStatus(`No pude leer «${file.name}»: ${err instanceof Error ? err.message : String(err)}.`, true);
    }
  }
  fileBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const f = fileInput.files?.[0];
    fileInput.value = '';
    if (f) void openFile(f);
  });
  input.addEventListener('dragover', (e) => {
    e.preventDefault();
    input.classList.add('soltar');
  });
  input.addEventListener('dragleave', () => input.classList.remove('soltar'));
  input.addEventListener('drop', (e) => {
    const f = e.dataTransfer?.files?.[0];
    input.classList.remove('soltar');
    if (!f) return;
    e.preventDefault();
    void openFile(f);
  });
  pdfBtn.addEventListener('click', () => {
    if (!output.value.trim()) return setStatus('Todavía no hay resultado para exportar.', true);
    const base = (sourceName.replace(/\.[^.]+$/, '') || 'corrector-plus').replace(/[\\/:*?"<>|]+/g, '-');
    const name = `${base}-${mode === 'traducir' ? `traducido-${to.value}` : 'parafraseado'}.pdf`;
    void deps
      .exportPdf(output.value, name)
      .then(() => setStatus(`Guardado «${name}» en Descargas.`))
      .catch((err: unknown) => setStatus(`No se pudo crear el PDF: ${err instanceof Error ? err.message : String(err)}.`, true));
  });

  copyBtn.addEventListener('click', () => {
    void deps.copy(output.value).then(() => setStatus('Copiado.'));
  });
  useBtn.addEventListener('click', () => {
    input.value = output.value;
    output.value = '';
    refreshInput();
  });

  // Mismo formato que Plantillas: columna a la izquierda con «Volver», el título y los modos.
  tabT.className = 'carpeta-item';
  tabP.className = 'carpeta-item';
  doc.body.append(
    H(
      'div',
      { className: 'pagina' },
      H(
        'aside',
        {},
        H('p', { className: 'volver' }, H('a', { href: 'options.html', id: 'volver', textContent: '← Volver a Corrector Plus' })),
        H('p', { className: 'ayuda-link' }, H('a', { href: 'ayuda.html#traducir', target: '_blank', textContent: '❓ Ayuda' })),
        H('h1', { textContent: 'Traducir y parafrasear' }),
        H('div', { className: 'carpetas', role: 'group' }, tabT, tabP),
      ),
      H(
        'main',
        {},
        H('p', { className: 'ayuda', textContent: 'Textos largos o links a páginas web. Usa la IA integrada de Google Chrome: corre en tu compu y el texto no sale del navegador.' }),
        H('div', { className: 'fila' }, fileBtn, fileInput, H('span', { className: 'ayuda', textContent: 'o arrastrá el archivo sobre el cuadro' })),
        input,
        H('div', { className: 'fila' }, fetchBtn, count),
        transRow,
        paraRow,
        H('div', { className: 'fila' }, run, stop),
        status,
        output,
        H('div', { className: 'fila' }, copyBtn, pdfBtn, useBtn),
      ),
    ),
  );
  refreshMode();

  // Texto mandado desde el menú del clic derecho o desde un campo.
  const pending = (await deps.storage.get(TOOL_KEY))[TOOL_KEY] as { texto?: unknown; modo?: unknown } | undefined;
  if (pending && typeof pending.texto === 'string') {
    input.value = pending.texto;
    if (pending.modo === 'parafrasear' || pending.modo === 'traducir') mode = pending.modo;
    refreshMode();
    await (deps.storage.remove ? deps.storage.remove(TOOL_KEY) : deps.storage.set({ [TOOL_KEY]: null }));
  }
  refreshInput();
  if (g.Translator === undefined && g.LanguageModel === undefined) setStatus(TRANSLATE_ERRORS['sin-ia'], true);
}
