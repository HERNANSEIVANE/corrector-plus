// Página «Traducir y revisar»: textos largos o links. Traducir, parafrasear y reformular con IA, revisar
// errores con el corrector y revisar el sentido con IA (la de Chrome o Qwen local).
import { downloadText } from './descarga';
import { aiStatus, downloadModel, REWRITE_ERRORS, rewriteChecked, type AIGlobals, type Tone } from './ia';
import { AI_ENGINE_KEY, aiGlobalsFor, cleanChoice, QWEN_MODEL_KEY } from './ollama';
import { asUrl, decodeHtml, detectLanguage, extractReadable, joinPieces, langName, splitChunks, translateLong, TRANSLATE_ERRORS, TRANSLATE_LANGS, type TranslateResult, type TranslatorGlobals } from './textos';

import { TOOL_KEY } from './prefs';
import type { Range } from './check';
import { ASK_ERRORS, checkSense, rephrase, REPHRASE_MAX, type PromptGlobals } from './analisis';
import { ACCEPT } from './archivos';
import { CHROME_AI, cleanFixMode, fixAll, fixNotice, modelLabel, type FixMode, type FixOne } from './corregir';
import { isHeading, isThreadText } from './hilos';
import { describeImage, imagesIn, readImages, withoutImages, type OcrLine } from './imagenes';
import { FIX_CHOICES, isMode, LENGTHS, MODES, select, THREAD_PARTS, threadLink, TONES, type Mode, type ToolRequest } from './pegar';
import { summarize, type Length } from './resumen';

export type ToolDeps = {
  storage: { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void>; remove?(key: string): Promise<void> };
  // Palabras inventadas según el corrector (para que el parafraseo no las muestre).
  invented(text: string, base: string): Promise<string[]>;
  // Pide permiso para leer ese sitio y trae la página.
  fetchPage(url: URL): Promise<{ bytes: Uint8Array; contentType: string | null } | 'sin-permiso'>;
  // Lee un hilo de X en una pestaña, con la sesión del usuario.
  readThread?(url: string, replies: boolean): Promise<{ text?: string; notice: string }>;
  // Lee el texto que hay en una imagen, sin mandarla a ningún lado.
  readImage?(url: string): Promise<OcrLine[]>;
  // Idioma según el navegador, sin bajar nada: respaldo si el detector de la IA no está.
  guessLanguage?(text: string): Promise<string | null>;
  copy(text: string): Promise<void>;
  // Abrir un archivo (PDF, Word, texto…) y guardar el resultado como PDF.
  readFile(file: File): Promise<{ text: string; name: string }>;
  exportPdf(text: string, fileName: string): Promise<void>;
  // El corrector, para «Revisar errores»: errores del texto, sugerencias de una palabra y la redacción con IA.
  check(text: string): Promise<Range[]>;
  suggest(word: string): Promise<string[]>;
  proofread?(text: string): Promise<Range[]>;
  // Corregir todo: un párrafo por vez, y con qué modelo.
  fix?(paragraph: string, mode: FixMode): Promise<FixOne>;
  fixModels?(choose?: string): Promise<{ models: string[]; chosen: string }>;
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

export async function startTools(doc: Document, deps: ToolDeps): Promise<void> {
  const g = deps.g ?? (globalThis as AIGlobals & TranslatorGlobals);
  const H = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Array<Node | string>) => h(doc, tag, props, ...kids);

  const fromHash = deps.hash?.slice(1);
  let mode: Mode = isMode(fromHash) ? fromHash : 'traducir';
  const tabs = new Map(MODES.map(([m, label]) => [m, H('button', { type: 'button', id: `modo-${m}`, textContent: label })]));

  const input = H('textarea', { id: 'entrada', rows: 12, placeholder: 'Pegá acá el texto (puede ser largo), un link a una página web o a un hilo de X (https://…) o abrí un archivo PDF, Word o TXT.' });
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
  const tone = select(doc, 'tono', 'Tono', TONES);
  const part = select(doc, 'hilo-que', 'Qué leer del hilo', THREAD_PARTS);
  const withImages = H('input', { type: 'checkbox', id: 'hilo-imagenes', checked: true });
  const partRow = H('div', { className: 'fila', id: 'fila-hilo', hidden: true }, 'Del hilo de X: ', part, H('label', {}, withImages, ' Leer también las imágenes'));
  // El hilo tal como se leyó y su link: si se cambia qué leer, se vuelve a leer.
  let thread: { text: string; url: string; notice: string } | null = null;

  const transRow = H('div', { className: 'fila', id: 'fila-traducir' }, 'De ', from, swap, ' a ', to);
  const paraRow = H('div', { className: 'fila', id: 'fila-parafrasear' }, 'Tono: ', tone);
  const sumLang = select(doc, 'resumen-idioma', 'Idioma del resumen', TRANSLATE_LANGS);
  const sumLength = select(doc, 'resumen-largo', 'Largo del resumen', LENGTHS);
  const sumRow = H('div', { className: 'fila', id: 'fila-resumir' }, 'Resumen en ', sumLang, ' Largo: ', sumLength);
  const fixHow = select(doc, 'correccion', 'Cómo corregir', FIX_CHOICES);
  const fixWith = select(doc, 'corregir-con', 'Con qué IA corregir', []);
  const fixWithBox = H('span', { hidden: true }, ' Con: ', fixWith);
  const fixRow = H('div', { className: 'fila', id: 'fila-corregir' }, 'Cómo: ', fixHow, fixWithBox);
  const withAi = H('input', { type: 'checkbox', id: 'con-ia' });
  const errRow = H('div', { className: 'fila', id: 'fila-errores' }, H('label', {}, withAi, ' Revisar también la redacción con IA (palabras que faltan o sobran; más lento)'));
  // Resultados de revisar y reformular: lista para elegir qué aplicar; el texto final queda en «Resultado».
  const findings = H('div', { id: 'hallazgos', hidden: true });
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
  // Llevar el resultado a otra función con un clic: pasa a ser el texto. Si esa función tiene opciones (idioma, tono),
  // espera a que se elijan; si no tiene, se ejecuta.
  const sendBtns = new Map(MODES.map(([m, label]) => [m, H('button', { type: 'button', id: `llevar-${m}`, textContent: label })]));
  const sendRow = H('div', { className: 'fila', id: 'llevar' }, 'Llevar el resultado a: ', ...sendBtns.values());

  const setStatus = (text: string, error = false) => {
    status.textContent = text;
    status.classList.toggle('error', error);
  };

  const refreshMode = () => {
    for (const [m, tab] of tabs) {
      tab.classList.toggle('activo', m === mode);
      tab.setAttribute('aria-pressed', String(m === mode));
    }
    transRow.hidden = mode !== 'traducir';
    paraRow.hidden = mode !== 'parafrasear';
    sumRow.hidden = mode !== 'resumir';
    errRow.hidden = mode !== 'errores';
    fixRow.hidden = mode !== 'corregir';
    run.textContent = MODES.find(([m]) => m === mode)![2];
    for (const [m, b] of sendBtns) b.hidden = m === mode;
  };
  const refreshInput = () => {
    const url = asUrl(input.value);
    const post = threadLink(input.value);
    fetchBtn.hidden = !url;
    fetchBtn.textContent = post ? '🔗 Leer el hilo' : '🔗 Traer el texto del link';
    partRow.hidden = !post && !(thread && input.value === thread.text);
    const n = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
    count.textContent = post ? 'Hilo de X: elegí las opciones y tocá el botón de abajo. Se abre en una pestaña, se lee y se cierra.' : url ? 'Link detectado: traé el texto de la página o tocá directamente el botón de abajo.' : n ? `${n} palabras · ${input.value.length} caracteres` : '';
    if (thread && input.value === thread.text) count.textContent += ` · ${thread.notice}`;
  };
  for (const [m, tab] of tabs) tab.addEventListener('click', () => ((mode = m), refreshMode()));
  input.addEventListener('input', refreshInput);
  part.addEventListener('change', () => {
    if (!thread || input.value !== thread.text) return;
    input.value = thread.url;
    refreshInput();
    setStatus(`Para leer el hilo de nuevo, tocá «${run.textContent}».`);
  });
  // Nunca «de español a español»: el idioma de «De» no se puede elegir en «a», y si coinciden «a» pasa a otro.
  const other = (lang: string) => (lang === 'es' ? 'en' : 'es');
  const syncLangs = () => {
    if (from.value !== 'auto' && to.value === from.value) to.value = other(from.value);
    for (const o of Array.from(to.options)) o.disabled = o.value === from.value;
  };
  swap.addEventListener('click', () => {
    if (from.value === 'auto') return;
    [from.value, to.value] = [to.value, from.value];
    syncLangs();
  });
  from.addEventListener('change', () => (syncLangs(), setStatus('')));
  to.addEventListener('change', () => setStatus(''));

  // Destino por defecto: español (o inglés si el texto ya está en español).
  to.value = 'es';
  syncLangs();

  async function loadLink(): Promise<boolean> {
    const url = asUrl(input.value);
    if (!url) return true;
    const post = threadLink(input.value);
    if (post && deps.readThread) {
      setStatus('Leyendo el hilo en X…');
      const { text, notice } = await deps.readThread(post.url, part.value === 'respuestas');
      if (text) {
        input.value = text;
        thread = { text: input.value, url: post.url, notice };
        refreshInput();
      }
      setStatus(notice, !text);
      return !!text;
    }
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
      if (needsClick(String(err))) {
        setStatus(`Falta tu permiso para leer ${url.hostname}: tocá «${run.textContent}» y aceptalo.`, true);
        return false;
      }
      setStatus(`No pude traer la página: ${err instanceof Error ? err.message : String(err)}. Copiá el texto y pegalo.`, true);
      return false;
    }
  }

  let signal = { aborted: false };
  const busy = (on: boolean) => {
    run.disabled = on;
    stop.hidden = !on;
    fetchBtn.disabled = on;
  };
  stop.addEventListener('click', () => (signal.aborted = true));
  fetchBtn.addEventListener('click', () => {
    busy(true);
    stop.hidden = true;
    void loadLink().catch((err: unknown) => setStatus(String(err), true)).finally(() => busy(false));
  });
  // Chrome solo baja un idioma o el modelo de IA justo después de un clic; si leer el link llevó tiempo, pide otro.
  const needsClick = (detail: string) => /gesture|activation|NotAllowed/i.test(detail);
  const askClick = () => setStatus(`El texto ya está cargado. Chrome necesita otro clic para bajar lo que falta: tocá «${run.textContent}».`, true);

  async function translate(text: string) {
    setStatus('Preparando el traductor de Chrome… (si falta el idioma, lo baja una sola vez)');
    let src = from.value;
    const isThread = isThreadText(text);
    if (src === 'auto') {
      // Si el texto ya está en el idioma de destino, el destino pasa a otro (nunca «de español a español»).
      const sample = isThread ? text.split('\n').filter((l) => !isHeading(l)).join('\n') : text;
      let blocked = false;
      const found =
        (await detectLanguage(sample, g, (pct) => setStatus(`Chrome está bajando el detector de idioma… ${pct}%`)).catch((err: unknown) => ((blocked = needsClick(String(err))), null))) ??
        (g.Translator ? await deps.guessLanguage?.(sample.slice(0, 3000)).catch(() => null) : null);
      if (!found && blocked) return askClick();
      if (found && isThread && found === to.value) {
        output.value = text;
        return setStatus(`El hilo ya está en ${langName(found)} (X lo muestra traducido o está escrito así).`);
      }
      if (found) {
        src = found;
        if (found === to.value) to.value = other(found);
      }
    }
    // Bajar un idioma puede tardar: con «Detener» se deja de esperar.
    const mine = signal;
    let poll: ReturnType<typeof setInterval> | undefined;
    const stopped = new Promise<TranslateResult>((done) => {
      poll = setInterval(() => mine.aborted && done({ ok: false, error: 'cancelado' }), 200);
    });
    const job = translateLong(text, {
      from: src,
      to: to.value,
      g,
      allowDownload: true,
      ...(isThread ? { keep: isHeading, mixed: from.value === 'auto' } : {}),
      signal: mine,
      onDownload: (pct) => !mine.aborted && setStatus(`Chrome está bajando el idioma… ${pct}%`),
      onProgress: (done, total, partial) => {
        if (mine.aborted) return;
        output.value = partial;
        setStatus(total > 1 ? `Traduciendo… parte ${done} de ${total}` : 'Traduciendo…');
      },
    });
    const res = await Promise.race([job, stopped]).finally(() => clearInterval(poll));
    if (res.ok) {
      output.value = res.text;
      setStatus(`Traducido de ${langName(res.from)} a ${langName(to.value)}.`);
    } else if (needsClick(res.detail ?? '')) askClick();
    else setStatus(TRANSLATE_ERRORS[res.error] + (res.detail ? ` (${res.detail})` : ''), res.error !== 'cancelado');
  }

  // Qwen o Gemma locales si se eligió en las opciones (con la IA de Chrome de respaldo).
  const aiFor = async () => aiGlobalsFor(cleanChoice({ ...(await deps.storage.get(AI_ENGINE_KEY)), ...(await deps.storage.get(QWEN_MODEL_KEY)) }), g);

  // La IA de Chrome se baja sola la primera vez, con el clic que pidió la tarea. false: se tocó «Detener».
  async function modelReady(ai: AIGlobals): Promise<boolean> {
    const st = await aiStatus(ai);
    if (st === 'available' || st === 'sin-ia' || st === 'unavailable') return true;
    const mine = signal;
    setStatus(downloadText());
    let poll: ReturnType<typeof setInterval> | undefined;
    const stopped = new Promise<false>((done) => {
      poll = setInterval(() => mine.aborted && done(false), 200);
    });
    const job = downloadModel((pct) => !mine.aborted && setStatus(downloadText(pct)), g).then(() => true);
    const ok = await Promise.race([job, stopped]).finally(() => clearInterval(poll));
    if (!ok) setStatus('Detenido. Chrome puede seguir bajando la IA; la próxima vez continúa desde ahí.');
    return ok;
  }

  // Resumir: un texto, una página o un hilo de X, en el idioma elegido.
  async function summary(text: string) {
    const ai = (await aiFor()) as PromptGlobals & AIGlobals;
    if (!(await modelReady(ai))) return;
    const mine = signal;
    let poll: ReturnType<typeof setInterval> | undefined;
    const stopped = new Promise<null>((done) => {
      poll = setInterval(() => mine.aborted && done(null), 200);
    });
    try {
      const job = summarize(ai, text, {
        lang: sumLang.value,
        length: sumLength.value as Length,
        stopped: () => mine.aborted,
        onProgress: (n, total) => !mine.aborted && setStatus(total > 1 ? `Resumiendo… parte ${n} de ${total}` : 'Resumiendo… (con una IA local puede tardar unos minutos)'),
      });
      const res = await Promise.race([job, stopped]);
      if (!res) return setStatus('Resumen detenido.');
      if (!res.ok) return setStatus(ASK_ERRORS[res.error] + (res.detail ? ` (${res.detail})` : ''), true);
      output.value = res.value;
      setStatus('Listo. Lo hizo una IA: si un dato es importante, comparalo con el texto.');
    } finally {
      clearInterval(poll);
    }
  }

  async function paraphrase(text: string) {
    const ai = await aiFor();
    const st = await aiStatus(ai);
    if (st === 'sin-ia' || st === 'unavailable') return setStatus(REWRITE_ERRORS['sin-ia'], true);
    if (!(await modelReady(ai))) return;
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

  const KIND: Record<string, string> = { spell: 'Ortografía', grammar: 'Gramática', context: 'Palabra fuera de contexto', style: 'Estilo' };
  const kindOf = (r: Range) => KIND[r.kind ?? 'spell'] ?? 'Gramática';
  // Un renglón de contexto alrededor del hallazgo, con lo marcado entre corchetes.
  const around = (text: string, start: number, end: number) => {
    const a = Math.max(0, start - 40);
    const b = Math.min(text.length, end + 40);
    return `${a > 0 ? '…' : ''}${text.slice(a, start)}[${text.slice(start, end)}]${text.slice(end, b)}${b < text.length ? '…' : ''}`.replace(/\s+/g, ' ');
  };
  const item = (...kids: Array<Node | string>) => H('li', {}, ...kids);

  // Revisar errores: el corrector (y, si se pide, la redacción con IA) sobre todo el texto. Cada
  // hallazgo con su corrección para tildar o destildar; el texto corregido queda en «Resultado».
  async function reviewErrors(text: string) {
    setStatus('Revisando…');
    let ranges = await deps.check(text);
    if (withAi.checked && deps.proofread) {
      setStatus('Revisando la redacción con IA… (puede tardar unos segundos por oración)');
      const extra = await deps.proofread(text).catch(() => [] as Range[]);
      ranges = [...ranges, ...extra.filter((x) => !ranges.some((r) => r.start < x.end && x.start < r.end))];
    }
    if (signal.aborted) return setStatus('Revisión detenida.');
    ranges = ranges.sort((a, b) => a.start - b.start);
    const rows: Array<{ r: Range; on: HTMLInputElement; pick: HTMLSelectElement }> = [];
    const apply = () => {
      let out = '';
      let at = 0;
      for (const { r, on, pick } of rows) {
        if (!on.checked || !pick.value || r.start < at) continue;
        out += text.slice(at, r.start) + pick.value;
        at = r.end;
      }
      output.value = out + text.slice(at);
    };
    const list = H('ol', { className: 'lista-hallazgos' });
    for (let i = 0; i < ranges.length; i++) {
      if (signal.aborted) break;
      const r = ranges[i]!;
      setStatus(`Buscando correcciones… ${i + 1} de ${ranges.length}`);
      const sugs = r.suggestions?.length ? r.suggestions : await deps.suggest(r.word).catch(() => [] as string[]);
      const on = H('input', { type: 'checkbox', checked: sugs.length > 0, disabled: !sugs.length });
      on.setAttribute('aria-label', `Aplicar la corrección de «${r.word}»`);
      const pick = H('select', {});
      for (const s of sugs.slice(0, 6)) pick.append(H('option', { value: s, textContent: s }));
      pick.hidden = !sugs.length;
      on.addEventListener('change', apply);
      pick.addEventListener('change', () => ((on.checked = true), apply()));
      rows.push({ r, on, pick });
      list.append(
        item(
          H('label', {}, on, ' ', H('b', { textContent: kindOf(r) }), `: «${r.word}» `, sugs.length ? '→ ' : '', pick),
          H('div', { className: 'ayuda', textContent: r.message ?? 'Posible error ortográfico.' }),
          H('div', { className: 'contexto', textContent: around(text, r.start, r.end) }),
        ),
      );
    }
    findings.replaceChildren(list);
    findings.hidden = !ranges.length;
    apply();
    setStatus(
      ranges.length
        ? `Encontré ${ranges.length} ${ranges.length === 1 ? 'posible error' : 'posibles errores'}. Tildá o destildá cada corrección; el texto corregido queda en «Resultado».`
        : 'No encontré errores.',
    );
  }

  // Revisar el sentido: la IA marca ambigüedades, contradicciones y palabras con otro significado.
  async function reviewSense(text: string) {
    const ai = (await aiFor()) as PromptGlobals & AIGlobals;
    if (!(await modelReady(ai))) return;
    const pieces = splitChunks(text, 2500);
    output.value = text;
    const list = H('ol', { className: 'lista-hallazgos' });
    let total = 0;
    let offset = 0;
    for (let i = 0; i < pieces.length; i++) {
      if (signal.aborted) return setStatus('Revisión detenida.');
      const body = pieces[i]!.body;
      const base = text.indexOf(body, offset);
      offset = base >= 0 ? base + body.length : offset;
      if (body.trim().split(/\s+/).length < 4) continue;
      setStatus(pieces.length > 1 ? `Revisando el sentido… parte ${i + 1} de ${pieces.length}` : 'Revisando el sentido…');
      const res = await checkSense(ai, body);
      if (!res.ok) return setStatus(ASK_ERRORS[res.error] + (res.detail ? ` (${res.detail})` : ''), true);
      for (const p of res.value) {
        total++;
        const use = H('button', { type: 'button', className: 'aplicar', textContent: `Aplicar: «${p.replacement}»`, hidden: !p.replacement });
        use.addEventListener('click', () => {
          // Se reemplaza en el resultado, que puede ya tener otros cambios: se busca el fragmento.
          const at = output.value.indexOf(p.fragment);
          if (at < 0) return setStatus(`Ese fragmento ya cambió en el resultado: «${p.fragment}».`, true);
          output.value = output.value.slice(0, at) + p.replacement + output.value.slice(at + p.fragment.length);
          use.disabled = true;
          use.textContent = 'Aplicado';
        });
        list.append(
          item(
            H('div', {}, H('b', { textContent: `«${p.fragment}»` })),
            H('div', { textContent: p.problem }),
            H('div', { className: 'contexto', textContent: base >= 0 ? around(text, base + p.start, base + p.end) : '' }),
            use,
          ),
        );
      }
    }
    findings.replaceChildren(list);
    findings.hidden = !total;
    setStatus(
      total
        ? `La IA marcó ${total} ${total === 1 ? 'punto' : 'puntos'} para revisar. Es una sugerencia: leelos y aplicá solo los que correspondan; los cambios quedan en «Resultado».`
        : 'La IA no encontró problemas de sentido.',
    );
  }

  // Reformular: tres versiones distintas, con el mismo significado, para elegir una.
  async function reformulate(text: string) {
    if (text.length > REPHRASE_MAX) {
      return setStatus(`Reformular trabaja con textos de hasta ${REPHRASE_MAX} caracteres (este tiene ${text.length}). Pegá una parte, o usá «Parafrasear» para el texto completo.`, true);
    }
    const ai = (await aiFor()) as PromptGlobals & AIGlobals;
    if (!(await modelReady(ai))) return;
    const lang = (await detectLanguage(text, g).catch(() => null)) ?? 'es';
    const checkable = lang === 'es' || lang === 'en' || lang === 'pt';
    // Por partes (párrafos): con un texto largo entero, los modelos locales devuelven una sola versión, pierden los
    // párrafos y cambian datos. De cada parte se piden tres versiones y después se unen: la 1 con la 1, la 2 con la 2…
    const mine = signal;
    let poll: ReturnType<typeof setInterval> | undefined;
    const stopped = new Promise<null>((done) => {
      poll = setInterval(() => mine.aborted && done(null), 200);
    });
    const pieces = splitChunks(text, 1200);
    const versions: string[][] = [];
    let same = 0;
    try {
      for (let i = 0; i < pieces.length; i++) {
        const body = pieces[i]!.body;
        // Un título o un renglón suelto queda como está.
        if (body.trim().split(/\s+/).length < 5) {
          versions.push([body]);
          continue;
        }
        setStatus(pieces.length > 1 ? `Reformulando… parte ${i + 1} de ${pieces.length}` : 'Reformulando…');
        // La IA responde cada parte toda junta: si se toca «Detener», se deja de esperarla.
        const res = await Promise.race([rephrase(ai, body, lang, (out) => (checkable ? deps.invented(out, lang) : [])), stopped]);
        if (!res) return setStatus('Reformulación detenida.');
        if (!res.ok && (res.error !== 'formato' || pieces.length === 1)) return setStatus(ASK_ERRORS[res.error] + (res.detail ? ` (${res.detail})` : ''), true);
        const got = res.ok ? res.value : [];
        if (!got.length) same++;
        versions.push(got.length ? got : [body]);
        // Lo que va quedando de la primera versión, para no esperar a ciegas.
        output.value = joinPieces(pieces.slice(0, i + 1), versions.map((v) => v[0]!));
      }
    } finally {
      clearInterval(poll);
    }
    const count = Math.max(...versions.map((v) => v.length));
    // Si de una parte salieron menos versiones, se repite la última que tenga.
    const whole = [...new Set(Array.from({ length: count }, (_, n) => joinPieces(pieces, versions.map((v) => v[Math.min(n, v.length - 1)]!))))].filter((v) => v !== text);
    if (!whole.length) return setStatus('La IA no dio versiones que se puedan usar (inventaba palabras). Probá de nuevo.', true);
    const list = H('ol', { className: 'lista-hallazgos' });
    whole.forEach((v, i) => {
      const use = H('button', { type: 'button', className: 'aplicar', textContent: 'Usar esta' });
      use.addEventListener('click', () => {
        output.value = v;
        setStatus(`Elegiste la versión ${i + 1}.`);
      });
      list.append(item(H('div', { className: 'version', textContent: v }), use));
    });
    findings.replaceChildren(list);
    findings.hidden = false;
    output.value = whole[0]!;
    setStatus(`${whole.length} ${whole.length === 1 ? 'versión' : 'versiones'}: elegí la que más te guste con «Usar esta».${same ? ` ${same} ${same === 1 ? 'parte quedó' : 'partes quedaron'} como estaban porque la IA no dio una versión que sirviera.` : ''}`);
  }

  // Corregir todo: el texto entero, párrafo por párrafo; el resultado queda listo para copiar.
  async function fixText(text: string) {
    if (!deps.fix) return;
    // Con la IA de Chrome (sin un modelo local elegido), si falta se baja.
    if ((fixWith.value || CHROME_AI) === CHROME_AI && !(await modelReady(g as AIGlobals))) return;
    const mine = signal;
    const how = cleanFixMode(fixHow.value);
    const by = fixWith.value ? ` con ${modelLabel(fixWith.value)}` : '';
    let poll: ReturnType<typeof setInterval> | undefined;
    const stopped = new Promise<null>((done) => {
      poll = setInterval(() => mine.aborted && done(null), 200);
    });
    try {
      const job = fixAll(text, (p) => deps.fix!(p, how), {
        stopped: () => mine.aborted,
        onProgress: (n, total) => !mine.aborted && setStatus(`Corrigiendo${by}…${total > 1 ? ` párrafo ${n} de ${total}` : ''} (con una IA local puede tardar medio minuto por párrafo)`),
      });
      const res = await Promise.race([job, stopped]);
      if (!res) return setStatus('Corrección detenida.');
      output.value = res.text;
      const n = res.paragraphs.length;
      setStatus([n ? `Listo: cambié ${n} ${n === 1 ? 'párrafo' : 'párrafos'}. Leelo antes de usarlo.` : 'No encontré nada para corregir.', fixNotice(res)].filter(Boolean).join(' '));
    } finally {
      clearInterval(poll);
    }
  }
  const showFixModels = async (choose?: string) => {
    const r = await deps.fixModels?.(choose);
    if (!r?.models.length) return;
    fixWith.replaceChildren(...r.models.map((m) => H('option', { value: m, textContent: modelLabel(m) })));
    fixWith.value = r.chosen;
    fixWithBox.hidden = false;
  };
  fixWith.addEventListener('change', () => void showFixModels(fixWith.value).catch(() => undefined));
  void showFixModels().catch(() => undefined);

  // Las imágenes del hilo pasan a ser texto, y queda en el cuadro para poder compararlo.
  async function images(text: string): Promise<string> {
    if (!isThreadText(text) || !imagesIn(text)) return text;
    if (!withImages.checked || !deps.readImage) return withoutImages(text);
    const choice = cleanChoice({ ...(await deps.storage.get(AI_ENGINE_KEY)), ...(await deps.storage.get(QWEN_MODEL_KEY)) });
    const lang = mode === 'resumir' ? sumLang.value : to.value;
    const mine = signal;
    const abort = new AbortController();
    const poll = setInterval(() => mine.aborted && abort.abort(), 200);
    try {
      const res = await readImages(text, {
        ocr: deps.readImage,
        describe: (url) => describeImage(url, lang, choice, g, abort.signal),
        stopped: () => mine.aborted,
        onProgress: (n, total) => !mine.aborted && setStatus(`Leyendo las imágenes… ${n} de ${total}`),
      });
      if (mine.aborted) return text;
      input.value = res.text;
      const list = `${res.read}${res.missed ? ` (${res.missed} sin leer)` : ''}`;
      if (thread) thread = { ...thread, text: input.value, notice: `${thread.notice} Imágenes leídas: ${list}.` };
      refreshInput();
      return input.value;
    } finally {
      clearInterval(poll);
    }
  }

  const execute = () =>
    void (async () => {
      signal = { aborted: false };
      busy(true);
      try {
        if (asUrl(input.value) && !(await loadLink())) return;
        if (signal.aborted) return setStatus('Detenido.');
        if (!input.value.trim()) return setStatus('Pegá un texto o un link primero.', true);
        output.value = '';
        findings.replaceChildren();
        findings.hidden = true;
        const text = await images(input.value);
        if (signal.aborted) return setStatus('Detenido.');
        const job = { traducir: translate, resumir: summary, parafrasear: paraphrase, reformular: reformulate, corregir: fixText, errores: reviewErrors, sentido: reviewSense }[mode];
        await job(text);
      } catch (err) {
        const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        if (needsClick(detail)) askClick();
        else setStatus(`No se pudo completar (${detail}).`, true);
      } finally {
        busy(false);
      }
    })();
  run.addEventListener('click', execute);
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
    const suffix = { traducir: `traducido-${to.value}`, parafrasear: 'parafraseado', resumir: 'resumido', reformular: 'reformulado', corregir: 'corregido', errores: 'corregido', sentido: 'revisado' }[mode];
    const name = `${base}-${suffix}.pdf`;
    void deps
      .exportPdf(output.value, name)
      .then(() => setStatus(`Guardado «${name}» en Descargas.`))
      .catch((err: unknown) => setStatus(`No se pudo crear el PDF: ${err instanceof Error ? err.message : String(err)}.`, true));
  });

  copyBtn.addEventListener('click', () => {
    void deps.copy(output.value).then(() => setStatus('Copiado.'));
  });
  const useOutput = () => {
    input.value = output.value;
    output.value = '';
    findings.replaceChildren();
    findings.hidden = true;
    // El aviso de lo anterior ya no corresponde al texto nuevo.
    setStatus('');
    refreshInput();
  };
  useBtn.addEventListener('click', useOutput);
  // Lo que hay que elegir en cada función antes de ejecutarla. Las que no están acá no tienen opciones.
  const choices: Partial<Record<Mode, { row: HTMLElement; first: HTMLElement; ask: string }>> = {
    traducir: { row: transRow, first: to, ask: 'Elegí el idioma' },
    resumir: { row: sumRow, first: sumLang, ask: 'Elegí el idioma y el largo del resumen' },
    parafrasear: { row: paraRow, first: tone, ask: 'Elegí el tono' },
    corregir: { row: fixRow, first: fixHow, ask: 'Elegí cómo corregir' },
    errores: { row: errRow, first: withAi, ask: 'Elegí si querés revisar también con IA' },
  };
  for (const [m, b] of sendBtns) {
    b.addEventListener('click', () => {
      if (run.disabled) return;
      if (!output.value.trim()) return setStatus('Todavía no hay resultado para llevar.', true);
      useOutput();
      mode = m;
      refreshMode();
      const c = choices[m];
      if (!c) return run.click();
      setStatus(`${c.ask} y tocá «${run.textContent}».`);
      c.row.scrollIntoView?.({ block: 'center' });
      c.first.focus({ preventScroll: true });
    });
  }

  // Mismo formato que Plantillas: columna a la izquierda con «Volver», el título y los modos.
  for (const tab of tabs.values()) tab.className = 'carpeta-item';
  doc.body.append(
    H(
      'div',
      { className: 'pagina' },
      H(
        'aside',
        {},
        H('p', { className: 'volver' }, H('a', { href: 'options.html', id: 'volver', textContent: '← Volver a Corrector Plus' })),
        H('p', { className: 'ayuda-link' }, H('a', { href: 'ayuda.html#traducir', target: '_blank', textContent: '❓ Ayuda' })),
        H('h1', { textContent: 'Traducir y revisar' }),
        H('div', { className: 'carpetas', role: 'group' }, ...tabs.values()),
      ),
      H(
        'main',
        {},
        H('p', { className: 'ayuda', textContent: 'Textos largos, links a páginas web o hilos de X. Usa el corrector y la IA de Google Chrome (o una local, Qwen o Gemma): corren en tu compu y el texto no sale de tu PC.' }),
        H('div', { className: 'fila' }, fileBtn, fileInput, H('span', { className: 'ayuda', textContent: 'o arrastrá el archivo sobre el cuadro' })),
        input,
        H('div', { className: 'fila' }, fetchBtn, count),
        partRow,
        transRow,
        sumRow,
        paraRow,
        fixRow,
        errRow,
        H('div', { className: 'fila' }, run, stop),
        status,
        findings,
        output,
        H('div', { className: 'fila' }, copyBtn, pdfBtn, useBtn),
        sendRow,
      ),
    ),
  );
  refreshMode();

  // Texto mandado desde el menú del clic derecho o desde un campo.
  const pending = (await deps.storage.get(TOOL_KEY))[TOOL_KEY] as
    | (Partial<Omit<ToolRequest, 'ejecutar'>> & { ejecutar?: boolean; aviso?: { texto?: unknown; error?: unknown }; link?: string })
    | undefined;
  if (pending && typeof pending.texto === 'string') {
    input.value = pending.texto;
    if (isMode(pending.modo)) mode = pending.modo;
    if (typeof pending.link === 'string') thread = { text: input.value, url: pending.link, notice: typeof pending.aviso?.texto === 'string' ? pending.aviso.texto : '' };
    // Las opciones ya elegidas en la configuración.
    const set = (el: HTMLSelectElement, v: unknown) => Array.from(el.options).some((x) => x.value === v) && (el.value = v as string);
    const o = pending.opciones ?? {};
    set(part, o.hilo);
    set(to, o.idioma);
    set(sumLang, o.idioma);
    set(sumLength, o.largo);
    set(tone, o.tono);
    set(fixHow, o.correccion);
    withAi.checked = o.ia === true;
    withImages.checked = o.imagenes !== false;
    refreshMode();
    await (deps.storage.remove ? deps.storage.remove(TOOL_KEY) : deps.storage.set({ [TOOL_KEY]: null }));
  }
  refreshInput();
  // Lo que se leyó del hilo de X (o por qué no se pudo).
  if (typeof pending?.aviso?.texto === 'string' && !pending.ejecutar) {
    const ask = choices[mode];
    setStatus(pending.aviso.error || !ask ? pending.aviso.texto : `${pending.aviso.texto} ${ask.ask} y tocá «${run.textContent}».`, !!pending.aviso.error);
  }
  if (pending?.ejecutar === true) execute();
  else if (g.Translator === undefined && g.LanguageModel === undefined) setStatus(TRANSLATE_ERRORS['sin-ia'], true);
}
