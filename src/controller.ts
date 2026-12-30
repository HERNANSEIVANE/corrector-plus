import { capSuggestions, lowerFirst, type Range } from './check';
import { prevWord, textPairs, wordsAround } from './context';
import { FIX_MODES, fixAll, fixNotice, highlight, modelLabel, type FixAll, type FixMode, type FixOne } from './corregir';
import { deltaCounts, peakCounts } from './learned';
import { editableHost, readField } from './field';
import { createBadge, type Badge } from './badge';
import { canDisable, ruleOf } from './reglas';
import { REWRITE_ERRORS, type RewriteResult, type Tone } from './ia';
import { closeMenu, errorAt, menuText, openCard, openMenu } from './menu';
import { caretOffset, mapEditable } from './offsets';
import { createPainter, type Painter } from './paint';
import { replaceInField, selectInField } from './replaceField';
import { createScheduler } from './scheduler';
import { shiftRanges } from './shift';
import { RULE_IA } from './redaccion';
import { COHERENCE_MAX, RULE_SENTIDO, WAITING_REASON, type CoherenceReply } from './coherencia';
import { porCuadro } from './cuadro';

export type Ports = {
  check(text: string): Promise<Range[]>;
  suggest(word: string, around?: { prev?: string; next?: string }): Promise<string[]>;
  // Corregir todo: un párrafo por vez, y con qué modelo (al pasar uno, queda elegido).
  fix?(paragraph: string, mode: FixMode): Promise<FixOne>;
  fixModels?(choose?: string): Promise<{ models: string[]; chosen: string }>;
  addWord(word: string): Promise<void>;
  // Aprendizaje por par (palabra anterior, palabra); opcional para no exigirlo en cada puerto.
  // kind 'context' = corrección de contexto (no se cuenta como error de tipeo).
  learn?(prev: string, word: string, choice: string, kind?: 'context'): Promise<void>;
  accept?(prev: string, word: string): Promise<void>;
  // Delta de bigramas locales (solo pares nuevos respecto al último texto de este campo).
  observe?(additions: Record<string, number>): Promise<void>;
  // Reglas de gramática y estilo: ignorar un caso o apagar la regla.
  disableRule?(rule: string): Promise<void>;
  // Sinónimos agrupados por sentido y reescritura con la IA del navegador.
  synonyms?(word: string): Promise<string[][]>;
  rewrite?(text: string, tone: Tone): Promise<RewriteResult>;
  // Antes de usar la IA por un clic: si falta la de Chrome, la baja y muestra el avance. Devuelve por qué no se pudo, o ''.
  aiReady?(use: 'rewrite' | 'fix', show: (text: string) => void, alive: () => boolean): Promise<string>;
  // Redacción completa con la IA de Chrome (palabras que faltan o sobran); llega después de la revisión común.
  proofread?(text: string): Promise<Range[]>;
  // ¿Es coherente? force: lo pidió la persona con el botón (aunque el aviso automático esté apagado).
  // early: las frases señaladas antes de que la IA termine de escribir el motivo.
  coherence?(text: string, force?: boolean, early?: (ranges: Range[]) => void): Promise<CoherenceReply>;
  // Se empezó a escribir: conviene ir cargando la IA de la coherencia.
  warm?(): void;
  // Traducir lo seleccionado (IA de Chrome) y abrir la página «Traducir y parafrasear» con un texto.
  translate?(text: string, to: string): Promise<{ ok: true; text: string } | { ok: false; message: string }>;
  openTools?(text: string, mode: 'traducir' | 'parafrasear'): Promise<void>;
};

const LETTER = /[\p{L}\p{M}]/u;

// La palabra que cubre la selección (doble clic); null si la selección abarca más de una.
export function wordAround(text: string, start: number, end: number): { word: string; start: number; end: number } | null {
  let a = start;
  let b = Math.max(start, end);
  while (b > a && !LETTER.test(text[b - 1]!)) b--;
  while (a < b && !LETTER.test(text[a]!)) a++;
  if (a === b) {
    // Selección vacía: la palabra donde está el cursor.
    while (a > 0 && LETTER.test(text[a - 1]!)) a--;
    while (b < text.length && LETTER.test(text[b]!)) b++;
  }
  while (a > 0 && LETTER.test(text[a - 1]!)) a--;
  while (b < text.length && LETTER.test(text[b]!)) b++;
  const word = text.slice(a, b);
  return word && [...word].every((c) => LETTER.test(c)) ? { word, start: a, end: b } : null;
}

// Inicio y fin de lo seleccionado dentro del campo, en el texto plano del campo.
function selectionOf(host: Element): { start: number; end: number } | null {
  if (host instanceof HTMLTextAreaElement || host instanceof HTMLInputElement) {
    if (host.selectionStart === null || host.selectionEnd === null) return null;
    return { start: host.selectionStart, end: host.selectionEnd };
  }
  const root = host.getRootNode() as ShadowRoot & { getSelection?: () => Selection | null };
  const sel = root.getSelection?.() ?? host.ownerDocument.defaultView?.getSelection();
  if (!sel || !sel.anchorNode) return null;
  const map = mapEditable(host);
  const a = caretOffset(map, { focusNode: sel.anchorNode, focusOffset: sel.anchorOffset }, host);
  const b = caretOffset(map, sel, host);
  return { start: Math.min(a, b), end: Math.max(a, b) };
}

// En Shadow DOM el evento llega retargeteado al host: el origen real es el primero del camino.
const origin = (ev: Event): EventTarget | null => (ev.composedPath?.()[0] as EventTarget | undefined) ?? ev.target;

export function startCorrector(doc: Document, ports: Ports, painter: Painter = createPainter(doc), withBadge = false): { stop(): void } {
  let host: Element | null = null;
  let ranges: Range[] = [];
  let lastText = '';
  // «Ignorar acá»: solo esa aparición, en ese campo, mientras esté el texto. No se guarda en ningún lado.
  // Se corre con las ediciones (como los subrayados); si se edita esa palabra, vuelve a revisarse.
  const skipped = new WeakMap<Element, { text: string; list: Range[] }>();
  const skippedFor = (el: Element, text: string): Range[] => {
    const s = skipped.get(el);
    if (!s) return [];
    if (s.text !== text) {
      s.list = shiftRanges(s.text, text, s.list);
      s.text = text;
    }
    return s.list;
  };
  const notSkipped = (el: Element, text: string, found: Range[]) => {
    const list = skippedFor(el, text);
    return list.length ? found.filter((r) => !list.some((s) => s.start === r.start && s.word === r.word && ruleOf(s) === ruleOf(r))) : found;
  };
  let observer: MutationObserver | null = null;
  let seq = 0;
  let scheduler: ReturnType<typeof createScheduler>;
  // Máximo visto por par en cada campo: borrar y reescribir no vuelve a sumar.
  const seenPairs = new WeakMap<Element, Record<string, number>>();
  // Solo se aprende de campos donde el usuario escribió de verdad (no de un simple foco).
  const edited = new WeakSet<Element>();
  let badge: Badge | null = null;
  const paint = (el: Element, found: Range[]) => {
    painter.paint(el, found);
    badge?.show(el, found);
  };

  // Palabras marcadas (ortografía o contexto) no cuentan como pares buenos; los signos no son palabras.
  const markedStarts = (found: Range[]) => new Set(found.filter((r) => r.kind !== 'punct' && r.kind !== 'coma').map((r) => r.start));

  const observeField = (el: Element, text: string, found: Range[]) => {
    if (!ports.observe || !text || !edited.has(el)) return;
    const after = textPairs(text, markedStarts(found));
    const seen = seenPairs.get(el) ?? {};
    const added = deltaCounts(seen, after);
    seenPairs.set(el, peakCounts(seen, after));
    if (Object.keys(added).length) void ports.observe(added);
  };

  const leave = () => {
    scheduler.cancel();
    aiScheduler.cancel();
    senseScheduler.cancel();
    senseDone = '';
    seq++;
    closeMenu();
    observer?.disconnect();
    observer = null;
    if (host) painter.clear(host);
    badge?.hide();
    hidePill();
    ranges = [];
    lastText = '';
    host = null;
  };

  const review = async () => {
    const el = host;
    if (!el) return;
    const my = ++seq;
    const { text } = readField(el);
    if (!text) {
      ranges = [];
      painter.clear(el);
      badge?.show(el, []);
      return;
    }
    try {
      const found = notSkipped(el, text, await ports.check(text));
      if (my !== seq || host !== el) return;
      // Lo que marcó la IA en la pasada anterior se mantiene (corrido con la edición) hasta que vuelva a revisar.
      const ai = ranges.filter((r) => (r.rule === RULE_IA || r.rule === RULE_SENTIDO) && text.slice(r.start, r.end) === r.word);
      ranges = withAi(found, ai);
      lastText = text;
      paint(el, ranges);
      observeField(el, text, found);
      if (ports.proofread) aiScheduler.touch();
      if (ports.coherence) senseScheduler.touch();
    } catch (err) {
      console.warn('[correctorcillo] revisión fallida', err);
    }
  };

  // Lo de la IA solo donde no marcó nada otra regla (esas son más precisas).
  const withAi = (found: Range[], ai: Range[]) => [
    ...found,
    // La coherencia abarca frases enteras: convive con los errores de adentro.
    ...ai.filter((a) => a.rule === RULE_SENTIDO || !found.some((f) => f.rule !== RULE_SENTIDO && f.start < a.end && a.start < f.end)),
  ].sort((a, b) => a.start - b.start);

  const reviewAi = async () => {
    const el = host;
    if (!el || !ports.proofread) return;
    const my = seq;
    const { text } = readField(el);
    if (!text || text !== lastText) return;
    try {
      const ai = notSkipped(el, text, await ports.proofread(text));
      if (my !== seq || host !== el || readField(el).text !== text) return;
      ranges = withAi(ranges.filter((r) => r.rule !== RULE_IA), ai);
      paint(el, ranges);
    } catch (err) {
      console.warn('[correctorcillo] revisión de redacción fallida', err);
    }
  };

  // Coherencia: solo si el texto cambió y tiene de qué contradecirse.
  let senseDone = '';
  // El texto que la IA está revisando ahora: si cambia, el pedido nuevo corta al anterior.
  let senseAsked = '';
  let senseRun = 0;
  // La tarjeta abierta sobre una frase cuyo motivo todavía no llegó.
  let pendingCard: { me: MouseEvent; start: number } | null = null;
  const showSense = (el: Element, text: string, found: Range[], done = true) => {
    if (host !== el || readField(el).text !== text || text !== lastText) return;
    if (done) senseDone = text;
    ranges = withAi(ranges.filter((r) => r.rule !== RULE_SENTIDO), notSkipped(el, text, found));
    paint(el, ranges);
    if (!done || !pendingCard) return;
    // Llegó el motivo con la tarjeta abierta: se completa ahí mismo.
    const { me, start } = pendingCard;
    pendingCard = null;
    const err = ranges.find((r) => r.rule === RULE_SENTIDO && r.start === start);
    if (!menuText().includes(WAITING_REASON)) return;
    if (err) showCard(me, err, true);
    else closeMenu();
  };
  const reviewSense = async () => {
    const el = host;
    if (!el || !ports.coherence) return;
    const { text } = readField(el);
    if (text === senseDone || text === senseAsked || text.length > COHERENCE_MAX || (text.match(/[\p{L}\p{M}]+/gu) ?? []).length < 10) return;
    const my = ++senseRun;
    senseAsked = text;
    try {
      const res = await ports.coherence(text, false, (found) => {
        if (my === senseRun) showSense(el, text, found, false);
      });
      if (res.ok && my === senseRun) showSense(el, text, res.ranges);
    } catch (err) {
      console.warn('[correctorcillo] revisión de coherencia fallida', err);
    } finally {
      if (my === senseRun) senseAsked = '';
    }
  };

  // Repinta al instante lo ya marcado, sin esperar la próxima revisión:
  // los editores que reconstruyen su DOM rompen los subrayados viejos.
  // Devuelve el texto si lo leyó, para no volver a recorrer el campo.
  const refresh = (): string | null => {
    if (!host || !ranges.length) return null;
    const { text } = readField(host);
    if (text !== lastText) {
      ranges = shiftRanges(lastText, text, ranges);
      lastText = text;
    }
    paint(host, ranges);
    return text;
  };

  const watch = (el: Element) => {
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) return;
    if (typeof MutationObserver === 'undefined') return;
    // Algunos editores insertan el texto sin disparar input: el cambio de DOM también cuenta.
    let seen = readField(el).text;
    // Un editor puede cambiar su DOM decenas de veces por tecla: se mira una vez por cuadro de pantalla.
    const changed = porCuadro(doc.defaultView, () => {
      if (host !== el) return;
      const text = refresh() ?? readField(el).text;
      if (text === seen) return;
      seen = text;
      scheduler.touch();
    });
    observer = new MutationObserver(changed);
    observer.observe(el, { childList: true, subtree: true, characterData: true });
  };

  scheduler = createScheduler(300, () => {
    void review();
  }, 1000);
  // La IA tarda más: espera una pausa más larga en la escritura.
  const aiScheduler = createScheduler(1200, () => {
    void reviewAi();
  });

  const senseScheduler = createScheduler(1500, () => {
    void reviewSense();
  });

  const inHost = (t: EventTarget | null): t is Element =>
    t instanceof Element && !!host && (t === host || host.contains(t));

  const onFocusIn = (ev: Event) => {
    const t = origin(ev);
    if (!(t instanceof Element)) return;
    const next = editableHost(t);
    if (!next) return;
    if (host && host !== next) leave();
    if (host !== next) {
      host = next;
      watch(next);
    }
    scheduler.touch();
  };

  const onFocusOut = (ev: Event) => {
    if (!inHost(origin(ev))) return;
    const next = (ev as FocusEvent).relatedTarget;
    if (next instanceof Node && host!.contains(next)) return;
    // Al cambiar de ventana o pestaña el campo sigue siendo el elemento activo.
    const root = host!.getRootNode() as Document | ShadowRoot;
    const active = root.activeElement ?? host!.ownerDocument.activeElement;
    if (active && (active === host || host!.contains(active))) return;
    leave();
  };

  // Editores que escriben el texto por su cuenta (Google Keep) no avisan con «input» ni con «focusin»:
  // solo llegan las teclas. Con eso se toma el campo y, si la tecla cambió el texto, se revisa.
  let sawInput = false;
  const onKeyUp = (ev: Event) => {
    const ke = ev as KeyboardEvent;
    const t = origin(ev);
    if (!inHost(t)) {
      if (!(t instanceof Element) || !editableHost(t)) return;
      onFocusIn(ev);
    }
    if (sawInput || !host || host instanceof HTMLInputElement || host instanceof HTMLTextAreaElement) return;
    if (ke.ctrlKey || ke.metaKey || ke.altKey || !(ke.key.length === 1 || ke.key === 'Backspace' || ke.key === 'Delete')) return;
    onInput(ev);
  };

  const onInput = (ev: Event) => {
    if (!inHost(origin(ev))) return;
    if (ev.type === 'input') sawInput = true;
    hidePill();
    if (!edited.has(host!)) ports.warm?.();
    edited.add(host!);
    closeMenu();
    refresh();
    scheduler.touch();
  };

  const onKeyDown = (ev: Event) => {
    sawInput = false;
    if (!inHost(origin(ev))) return;
    const ke = ev as KeyboardEvent;
    if (ke.key !== 'Enter' || ke.shiftKey) return;
    if (host instanceof HTMLTextAreaElement && !ke.ctrlKey && !ke.metaKey) return;
    scheduler.cancel();
    closeMenu();
    painter.clear(host!);
    ranges = [];
    seq++;
    scheduler.touch();
  };

  const onSubmit = (ev: Event) => {
    if (!host || !(ev.target instanceof Element) || !ev.target.contains(host)) return;
    leave();
  };

  // Aplica una sugerencia y aprende de ella (salvo signos y reglas, que no son typos).
  const apply = (el: Element, err: Range, word: string) => {
    if (host !== el) return;
    const prev = prevWord(readField(el).text, err.start);
    const plain = !err.kind || err.kind === 'spell' || err.kind === 'context';
    if (replaceInField(el, err.start, err.word, word, err.at) && plain) {
      // Lo aprendido se guarda en minúscula: la mayúscula era por ir al principio.
      const choice = err.cap ? lowerFirst(word) : word;
      if (err.kind === 'context') void ports.learn?.(prev, err.word, choice, 'context');
      else void ports.learn?.(prev, err.word, choice);
    }
    scheduler.touch();
  };

  const showCard = (me: MouseEvent, err: Range, below: boolean) => {
    const el = host!;
    const prev = prevWord(readField(el).text, err.start);
    const known = err.suggestions ?? [];
    pendingCard = err.rule === RULE_SENTIDO && err.message?.endsWith(WAITING_REASON) ? { me, start: err.start } : null;
    // Las de contexto, reglas y puntuación ya vienen calculadas; a las comunes se suman las del corrector.
    const plain = !err.kind || err.kind === 'spell';
    const asked = plain ? ports.suggest(err.word, wordsAround(readField(el).text, err.start, err.end)) : Promise.resolve([] as string[]);
    void asked
      .catch((e) => {
        console.warn('[correctorcillo] sugerencias fallidas', e);
        return [] as string[];
      })
      .then((more) => {
        if (host !== el) return;
        const rule = ruleOf(err);
        // Saca hallazgos de la vista ya, sin esperar la próxima revisión.
        const drop = (keep: (r: Range) => boolean) => {
          if (host !== el) return;
          ranges = ranges.filter(keep);
          paint(el, ranges);
        };
        openMenu({
          event: me,
          error: err,
          below,
          suggestions: capSuggestions(err, [...known, ...more]),
          onSuggest: (word) => apply(el, err, word),
          onAdd: () => {
            if (host !== el) return;
            const done = err.kind === 'context' ? ports.accept?.(prev, err.word) : ports.addWord(err.word);
            void Promise.resolve(done).then(() => scheduler.touch());
          },
          onIgnore: rule
            ? () => {
                if (host !== el) return;
                const s = skipped.get(el) ?? { text: lastText, list: [] };
                skippedFor(el, lastText);
                s.list.push(err);
                skipped.set(el, s);
                drop((r) => r !== err);
              }
            : undefined,
          onDisableRule: rule && canDisable(rule)
            ? () => {
                drop((r) => ruleOf(r) !== rule);
                void ports.disableRule?.(rule);
              }
            : undefined,
        });
      });
  };

  const onContextMenu = (ev: Event) => {
    if (!host || !ranges.length || !inHost(origin(ev))) return;
    const { caret } = readField(host);
    const err = errorAt(ranges, caret);
    if (!err) return;
    const me = ev as MouseEvent;
    me.preventDefault();
    me.stopPropagation();
    showCard(me, err, false);
  };

  // Clic común sobre algo subrayado: la tarjeta con la explicación y las correcciones (como LanguageTool).
  const onClick = (ev: Event) => {
    const me = ev as MouseEvent;
    if (me.button !== 0 || me.shiftKey || me.ctrlKey || me.metaKey || me.altKey) return;
    if (!host || !ranges.length || !inHost(origin(ev))) return;
    if (host instanceof HTMLTextAreaElement || host instanceof HTMLInputElement) {
      if (host.selectionStart !== host.selectionEnd) return;
    } else {
      const root = host.getRootNode() as ShadowRoot & { getSelection?: () => Selection | null };
      const sel = root.getSelection?.() ?? host.ownerDocument.defaultView?.getSelection();
      if (sel && !sel.isCollapsed) return;
    }
    const err = errorAt(ranges, readField(host).caret);
    if (!err) return;
    showCard(me, err, true);
  };

  // Reemplaza un tramo del campo (sinónimo o texto reescrito) y vuelve a revisar.
  const replaceSpan = (el: Element, start: number, expected: string, next: string) => {
    if (host !== el) return;
    replaceInField(el, start, expected, next);
    scheduler.touch();
  };

  // Doble clic sobre una palabra (que no esté marcada como error): sus sinónimos.
  const onDblClick = (ev: Event) => {
    if (!ports.synonyms || !host || !inHost(origin(ev))) return;
    const me = ev as MouseEvent;
    const sel = selectionOf(host);
    if (!sel) return;
    const el = host;
    const w = wordAround(readField(el).text, sel.start, sel.end);
    if (!w || ranges.some((r) => r.start < w.end && r.end > w.start)) return;
    hidePill();
    void ports
      .synonyms(w.word)
      .catch(() => [] as string[][])
      .then((groups) => {
        if (host !== el) return;
        openCard({
          doc: el.ownerDocument,
          x: me.clientX,
          y: me.clientY,
          color: '#1a73e8',
          label: `Sinónimos de «${w.word}»`,
          build(c) {
            if (!groups.length) c.note('No encontré sinónimos para esta palabra.', { color: '#80868b', fontStyle: 'italic' });
            groups.forEach((g, i) => {
              if (groups.length > 1) c.heading(`Sentido ${i + 1}`);
              for (const s of g) c.chip(s, () => replaceSpan(el, w.start, w.word, s));
            });
          },
        });
      });
  };

  // Al seleccionar una frase (3 palabras o más) con el mouse: botón para reescribirla con IA.
  let pill: HTMLElement | null = null;
  function hidePill() {
    pill?.remove();
    pill = null;
  }

  // «¿Tiene sentido?»: la misma revisión, pedida en el momento y con la respuesta a la vista.
  const openSense = (el: Element, x: number, y: number) => {
    const { text } = readField(el);
    openCard({
      doc: el.ownerDocument,
      x,
      y,
      color: '#7b1fa2',
      label: '¿Tiene sentido?',
      sticky: true,
      build(c) {
        const say = (...lines: Array<[string, Partial<CSSStyleDeclaration>?]>) => {
          c.clear();
          for (const [t, css] of lines) c.note(t, css);
          c.action('Cerrar', () => undefined);
        };
        if (!text.trim()) return say(['Todavía no hay nada escrito.']);
        if (text.length > COHERENCE_MAX) return say([`Puedo revisar hasta ${COHERENCE_MAX} caracteres (este texto tiene ${text.length}).`]);
        say(['Revisando si es coherente… (puede tardar medio minuto)', { color: '#5f6368', fontStyle: 'italic' }]);
        void (async () => {
          const wait = await ports.aiReady?.('fix', (t) => c.el.isConnected && say([t, { color: '#5f6368' }]), () => c.el.isConnected);
          if (!c.el.isConnected) return;
          if (wait) return say([wait, { color: '#b3261e' }]);
          const res = await ports.coherence!(text, true);
          if (!c.el.isConnected) return;
          if (!res.ok) return say([res.message, { color: '#b3261e' }]);
          showSense(el, text, res.ranges);
          if (!res.ranges.length) say(['No encontré incoherencias: lo que escribiste tiene sentido. ✓', { color: '#188038' }]);
          else say(...res.ranges.flatMap((r): Array<[string, Partial<CSSStyleDeclaration>?]> => [[`«${r.word}»`, { fontWeight: '600', padding: '6px 12px 0' }], [r.message ?? '']]));
          c.place();
        })();
      },
    });
  };

  // Cada párrafo cambiado se reemplaza por separado, del último al primero: así no se rompen los renglones del campo.
  const replaceParagraphs = async (el: Element, start: number, original: string, res: FixAll): Promise<boolean> => {
    if (host !== el || readField(el).text.slice(start, start + original.length) !== original) return false;
    for (const p of [...res.paragraphs].reverse()) {
      const at = start + p.start;
      // El editor de WhatsApp y Facebook (Lexical) se entera de lo seleccionado un instante después: sin esta espera no cambia nada.
      if (!selectInField(el, at, at + p.before.length)) return false;
      await new Promise((done) => setTimeout(done, 60));
      if (!replaceInField(el, at, p.before, p.after)) return false;
      // Y rearma su contenido después de cada cambio: se comprueba que haya quedado.
      await new Promise((done) => setTimeout(done, 60));
      if (!readField(el).text.startsWith(p.after.slice(0, 40), at)) return false;
    }
    scheduler.touch();
    return true;
  };

  // Corregir todo (el campo entero o lo seleccionado): muestra cómo queda, con lo cambiado resaltado, y se reemplaza con un clic.
  const openFix = (el: Element, x: number, y: number, start: number, original: string, first: FixMode) => {
    let run = 0;
    openCard({
      doc: el.ownerDocument,
      x,
      y,
      color: '#188038',
      label: 'Corregir todo',
      sticky: true,
      build(c) {
        const go = async (mode: FixMode, choose?: string) => {
          const my = ++run;
          const live = () => my === run && c.el.isConnected;
          c.clear();
          const status = c.note('Corrigiendo…', { color: '#5f6368', fontStyle: 'italic' });
          c.action('Cancelar', () => run++);
          const ai = await ports.fixModels?.(choose).catch(() => undefined);
          if (!live()) return;
          const wait = await ports.aiReady?.('fix', (t) => (status.textContent = t), live);
          if (!live()) return;
          const by = ai?.models.length ? ` con ${modelLabel(ai.chosen)}` : '';
          let res: FixAll | null = null;
          let failed = '';
          try {
            res = await fixAll(original, (p) => ports.fix!(p, mode), {
              stopped: () => !live(),
              onProgress: (n, total) => (status.textContent = `Corrigiendo${by}…${total > 1 ? ` párrafo ${n} de ${total}` : ''}${ai && ai.chosen !== 'chrome' ? ' (puede tardar medio minuto por párrafo)' : ''}`),
            });
          } catch (err) {
            failed = err instanceof Error ? err.message : String(err);
          }
          if (!live()) return;
          c.clear();
          if (!res) c.note(`No se pudo corregir: ${failed}.`, { color: '#b3261e' });
          else {
            const done = res;
            const why = fixNotice(done);
            if (wait || why) c.note(wait || why, { color: '#b06000' });
            if (!done.paragraphs.length) c.note('No encontré nada para corregir.');
            else {
              const box = c.note('', { background: '#f8f9fa', borderLeft: '3px solid #188038', margin: '4px 12px', padding: '6px 8px' });
              box.className = 'correctorcillo-corregido';
              for (const part of highlight(original, done.text)) {
                const s = el.ownerDocument.createElement('span');
                s.textContent = part.text;
                if (part.changed) Object.assign(s.style, { background: '#ceead6', borderRadius: '2px' });
                box.append(s);
              }
              c.chip('Reemplazar', () => {
                void replaceParagraphs(el, start, original, done).then((ok) => {
                  if (ok) return c.close();
                  c.note('No pude cambiar todo el texto en este campo (puede que lo hayas modificado mientras tanto). Fijate cómo quedó y probá de nuevo.', { color: '#b3261e' });
                });
              }, true);
            }
          }
          for (const [m, label] of FIX_MODES) if (m !== mode || !res) c.chip(label, () => void go(m), true);
          const others = ai?.models.filter((m) => m !== ai.chosen) ?? [];
          if (others.length) {
            c.heading(`Lo hizo ${modelLabel(ai!.chosen)}. Probar con:`);
            for (const m of others) c.chip(modelLabel(m), () => void go(mode, m), true);
          }
          c.action('Cerrar', () => run++);
          c.place();
        };
        // La tarjeta todavía no está en la página: se arranca apenas se muestra.
        void Promise.resolve().then(() => go(first));
      },
    });
  };

  const openRewrite = (el: Element, x: number, y: number, start: number, original: string) => {
    const tones: Array<[Tone, string]> = [['formal', 'Más formal'], ['natural', 'Más natural'], ['claro', 'Más claro']];
    openCard({
      doc: el.ownerDocument,
      x,
      y,
      color: '#7b1fa2',
      label: 'Reescribir con IA',
      message: 'Elegí cómo querés que quede. Corre en tu compu: el texto no sale de tu navegador.',
      build(c) {
        const run = (tone: Tone) => {
          c.clear();
          const status = c.note('Reescribiendo…', { color: '#80868b', fontStyle: 'italic' });
          void (async () => {
            const live = () => status.isConnected;
            const wait = await ports.aiReady?.('rewrite', (t) => (status.textContent = t), live);
            if (ports.aiReady && !live()) return;
            if (wait) {
              c.clear();
              c.note(wait, { color: '#b3261e' });
              for (const [t, label] of tones) c.chip(label, () => run(t), true);
              return extras();
            }
            status.textContent = 'Reescribiendo…';
            const res = await ports.rewrite!(original, tone);
            c.clear();
            if (!res.ok) {
              const why = res.error === 'inventa' && res.detail ? ` (inventó: ${res.detail})` : '';
              c.note(REWRITE_ERRORS[res.error] + why, { color: '#b3261e' });
              for (const [t, label] of tones) c.chip(label, () => run(t), true);
              extras();
              return;
            }
            c.note(res.text, { background: '#f8f9fa', borderLeft: '3px solid #7b1fa2', margin: '4px 12px', padding: '6px 8px' });
            c.chip('Reemplazar', () => replaceSpan(el, start, original, res.text));
            c.chip('Otra versión', () => run(tone), true);
            for (const [t, label] of tones) if (t !== tone) c.chip(label, () => run(t), true);
            extras();
          })();
        };
        const translate = (to: string) => {
          c.clear();
          c.note('Traduciendo…', { color: '#80868b', fontStyle: 'italic' });
          void ports.translate!(original, to).then((res) => {
            c.clear();
            if (!res.ok) c.note(res.message, { color: '#b3261e' });
            else {
              c.note(res.text, { background: '#f8f9fa', borderLeft: '3px solid #7b1fa2', margin: '4px 12px', padding: '6px 8px' });
              c.chip('Reemplazar', () => replaceSpan(el, start, original, res.text));
            }
            for (const [t, label] of tones) c.chip(label, () => run(t), true);
            extras();
          });
        };
        // Traducir y la página completa (para textos largos), debajo de los tonos.
        function extras() {
          if (ports.translate) {
            c.heading('Traducir');
            for (const [to, label] of [['en', 'Al inglés'], ['es', 'Al español'], ['pt', 'Al portugués']] as const) c.chip(label, () => translate(to), true);
          }
          if (ports.openTools) c.chip('Abrir en «Traducir y revisar»', () => void ports.openTools!(original, 'parafrasear'), true);
        }
        if (ports.fix) for (const [m, label] of FIX_MODES) c.chip(label, () => openFix(el, x, y, start, original, m));
        for (const [t, label] of tones) c.chip(label, () => run(t), true);
        extras();
      },
    });
  };

  const onMouseUp = (ev: Event) => {
    if (!ports.rewrite || !host || !inHost(origin(ev))) return;
    const me = ev as MouseEvent;
    const el = host;
    // Después del mouseup la selección ya quedó armada.
    setTimeout(() => {
      if (host !== el) return;
      const sel = selectionOf(el);
      const text = readField(el).text;
      const chosen = sel ? text.slice(sel.start, sel.end) : '';
      if (!sel || chosen.trim().split(/\s+/).length < 3 || chosen.length > 6000) return hidePill();
      hidePill();
      const doc = el.ownerDocument;
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'correctorcillo-reescribir';
      b.textContent = ports.fix ? '✎ Corregir o reescribir' : '✎ Reescribir';
      b.title = 'Corrector Plus: corregir o reescribir con IA';
      Object.assign(b.style, {
        position: 'fixed', left: `${me.clientX + 8}px`, top: `${me.clientY + 12}px`, zIndex: '2147483646', border: '0', borderRadius: '14px',
        background: '#7b1fa2', color: '#fff', font: '600 12px/1 system-ui,sans-serif', padding: '6px 10px', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,.25)',
      } satisfies Partial<CSSStyleDeclaration>);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', (e) => {
        e.preventDefault();
        hidePill();
        openRewrite(el, me.clientX, me.clientY, sel.start, chosen);
      });
      doc.body.append(b);
      pill = b;
    }, 0);
  };

  const onDownAnywhere = (ev: Event) => {
    if (pill && origin(ev) !== pill) hidePill();
  };

  if (withBadge) {
    badge = createBadge(doc, {
      suggest: (r) => ports.suggest(r.word, host ? wordsAround(readField(host).text, r.start, r.end) : {}).then((list) => capSuggestions(r, list)),
      apply: (r, s) => {
        if (host) apply(host, r, s);
      },
      ...(ports.coherence ? { sense: (x: number, y: number) => void (host && openSense(host, x, y)) } : {}),
      ...(ports.fix
        ? {
            fix: (mode: FixMode, x: number, y: number) => {
              if (host) openFix(host, x, y, 0, readField(host).text, mode);
            },
          }
        : {}),
      // Igual que en la tarjeta: la palabra al diccionario, o ignorar este caso.
      addWord: (r) => {
        void Promise.resolve(ports.addWord(r.word)).then(() => scheduler.touch());
        if (host) {
          ranges = ranges.filter((x) => (x.kind && x.kind !== 'spell') || x.word !== r.word);
          paint(host, ranges);
        }
      },
      ignore: (r) => {
        const el = host;
        if (!el || !ruleOf(r)) return;
        const s = skipped.get(el) ?? { text: lastText, list: [] };
        skippedFor(el, lastText);
        s.list.push(r);
        skipped.set(el, s);
        ranges = ranges.filter((x) => x !== r);
        paint(el, ranges);
      },
    });
  }

  const cap: AddEventListenerOptions = { capture: true };
  doc.addEventListener('focusin', onFocusIn, cap);
  doc.addEventListener('focusout', onFocusOut, cap);
  doc.addEventListener('input', onInput, cap);
  doc.addEventListener('keydown', onKeyDown, cap);
  doc.addEventListener('keyup', onKeyUp, cap);
  doc.addEventListener('submit', onSubmit, cap);
  doc.addEventListener('contextmenu', onContextMenu, cap);
  doc.addEventListener('click', onClick, cap);
  doc.addEventListener('dblclick', onDblClick, cap);
  doc.addEventListener('mouseup', onMouseUp, cap);
  doc.addEventListener('mousedown', onDownAnywhere, cap);

  return {
    stop() {
      leave();
      doc.removeEventListener('focusin', onFocusIn, cap);
      doc.removeEventListener('focusout', onFocusOut, cap);
      doc.removeEventListener('input', onInput, cap);
      doc.removeEventListener('keydown', onKeyDown, cap);
      doc.removeEventListener('keyup', onKeyUp, cap);
      doc.removeEventListener('submit', onSubmit, cap);
      doc.removeEventListener('contextmenu', onContextMenu, cap);
      doc.removeEventListener('click', onClick, cap);
      doc.removeEventListener('dblclick', onDblClick, cap);
      doc.removeEventListener('mouseup', onMouseUp, cap);
      doc.removeEventListener('mousedown', onDownAnywhere, cap);
    },
  };
}
