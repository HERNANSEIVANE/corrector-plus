// Página de opciones: mis palabras y lo aprendido por contexto, con exportar e importar.
import { RULE_SENTIDO } from './coherencia';
import { emptyLearned, parseLearned, type Learned } from './learned';
import { ACCOUNT_KEY, SYNC_STATE_KEY, type SyncState } from './respaldo';
import {
  cleanWords, describeFix, exportData, LEARNED_KEY, listWords, mergeImport, parseImport,
  cleanLevel, LANG_KEY, LEVEL_KEY, TOOL_KEY, removeFix, removeWord, RULES_OFF_KEY, WORDS_KEY,
} from './prefs';
import { ruleMessage } from './reglas';
import { activeSitesSection, sitesSection } from './sitios-ui';
import { cleanLang, LANGS, type Lang } from './idioma';
import { aiStatus, downloadModel } from './ia';
import { AI_ENGINE_KEY, cleanChoice, cleanEngine, ENGINE_NAMES, modelsFor, OLLAMA_DOWNLOAD, OLLAMA_ORIGINS, ollamaModels, ollamaRunning, pullModel, QWEN_MODEL_KEY, SUGGESTED } from './ollama';
import { pasteSection, type ToolRequest } from './pegar';
import { openUserDict, VALID } from './userDict';

export type Area = { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> };
export type Deps = {
  confirm(msg: string): boolean;
  download(name: string, json: string): void;
  // Habla con el segundo plano (entrar con Google, copia en Drive).
  google?: (msg: object) => Promise<unknown>;
  reload?: () => void;
  // Abre «Traducir y revisar» y pide permiso para leer un sitio (con el clic).
  openTools?(modo: string): Promise<void>;
  grantSite?(url: URL): Promise<boolean>;
  // IA local: permiso para hablar con Ollama (con el clic), los modelos instalados e instalar uno.
  ollama?: { grant(): Promise<boolean>; models(): Promise<string[]>; running?(): Promise<boolean>; pull?(model: string, onProgress: (pct: number) => void): Promise<void> };
};

export async function startOptions(doc: Document, area: Area, deps: Deps = browserDeps(doc)): Promise<void> {
  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string>) => {
    const el = Object.assign(doc.createElement(tag), props) as HTMLElementTagNameMap[K];
    el.append(...kids);
    return el;
  };

  // Se relee antes de cada cambio: otra pestaña pudo haber aprendido algo mientras tanto.
  const readWords = async () => cleanWords((await area.get(WORDS_KEY))[WORDS_KEY]);
  const readLearned = async () => parseLearned((await area.get(LEARNED_KEY))[LEARNED_KEY]);
  let words = await readWords();
  let learned = await readLearned();
  // Reglas de gramática apagadas desde la tarjeta.
  const readList = async (key: string) => cleanWords((await area.get(key))[key]);
  let rulesOff = await readList(RULES_OFF_KEY);
  const saveList = async (key: string, value: string) => {
    const next = (await readList(key)).filter((v) => v !== value);
    await area.set({ [key]: next });
    rulesOff = next;
    render();
  };

  const status = h('p', { className: 'estado' });
  status.setAttribute('role', 'status');
  const say = (msg: string, error = false) => {
    status.textContent = msg;
    status.classList.toggle('error', error);
  };

  const saveWords = async (change: (w: string[]) => string[]) => {
    words = change(await readWords());
    await area.set({ [WORDS_KEY]: words });
    render();
  };
  const saveLearned = async (change: (l: Learned) => Learned) => {
    learned = change(await readLearned());
    await area.set({ [LEARNED_KEY]: learned });
    render();
  };

  const item = (text: string, onDelete: () => void) => {
    const del = h('button', { type: 'button', textContent: 'Borrar', className: 'borrar' });
    del.setAttribute('aria-label', `Borrar «${text}»`);
    del.addEventListener('click', onDelete);
    return h('li', {}, h('span', { className: 'texto', textContent: text }), del);
  };

  // Una palabra de mi diccionario: se puede editar ahí mismo (Enter guarda, Escape cancela) o borrar.
  // Selección para borrar varias de una vez; sigue marcada al cambiar de página o buscar.
  const selected = new Set<string>();
  const wordItem = (w: string) => {
    const li = item(w, () => void saveWords((ws) => removeWord(ws, w)).then(() => say(`Borrada «${w}».`)));
    const edit = h('button', { type: 'button', textContent: 'Editar', className: 'borrar editar' });
    edit.setAttribute('aria-label', `Editar «${w}»`);
    li.lastElementChild!.before(edit);
    edit.addEventListener('click', () => {
      const input = h('input', { type: 'text', value: w, className: 'edicion', autocomplete: 'off' });
      input.setAttribute('aria-label', `Nuevo texto para «${w}»`);
      const ok = h('button', { type: 'button', textContent: 'Guardar', className: 'borrar' });
      const cancel = h('button', { type: 'button', textContent: 'Cancelar', className: 'borrar' });
      const save = () =>
        void (async () => {
          const next = input.value.trim();
          if (next === w) return render();
          if (!VALID.test(next)) return say(`«${next}» no es una palabra (solo letras, sin espacios).`, true);
          const current = await readWords();
          if (current.includes(next)) return say(`«${next}» ya está en tu diccionario.`, true);
          await saveWords((ws) => ws.map((x) => (x === w ? next : x)));
          say(`Cambiada «${w}» por «${next}».`);
        })();
      ok.addEventListener('click', save);
      cancel.addEventListener('click', () => render());
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') render();
      });
      li.replaceChildren(input, h('span', { className: 'acciones' }, ok, cancel));
      input.focus();
      input.select();
    });
    li.append(h('span', { className: 'acciones' }, edit, li.lastElementChild!));
    const box = h('input', { type: 'checkbox', className: 'marca', checked: selected.has(w) });
    box.setAttribute('aria-label', `Seleccionar «${w}»`);
    box.addEventListener('change', () => {
      if (box.checked) selected.add(w);
      else selected.delete(w);
      updateBulk();
    });
    const name = li.firstElementChild!;
    li.prepend(h('label', { className: 'palabra' }, box, name));
    return li;
  };

  // Mis palabras
  const filter = h('input', { type: 'search', id: 'filtro', placeholder: '🔍 Buscar palabra…' });
  filter.setAttribute('aria-label', 'Buscar en mi diccionario');
  // De a 20 por página: con cientos de palabras la lista se vuelve imposible.
  const PER_PAGE = 10;
  let page = 0;
  const prevBtn = h('button', { type: 'button', id: 'anterior', textContent: '← Anterior' });
  const nextBtn = h('button', { type: 'button', id: 'siguiente', textContent: 'Siguiente →' });
  const pageInfo = h('span', { id: 'pagina', className: 'ayuda' });
  const pager = h('div', { className: 'fila paginas' }, prevBtn, pageInfo, nextBtn);

  // Borrar varias: «Seleccionar todas» marca las de la página que se ve.
  const allBox = h('input', { type: 'checkbox', id: 'todas' });
  const bulkDel = h('button', { type: 'button', id: 'borrar-seleccionadas', className: 'peligro' });
  const clearSel = h('button', { type: 'button', id: 'deseleccionar', textContent: 'Deseleccionar' });
  const bulk = h('div', { className: 'fila' }, h('label', { className: 'palabra' }, allBox, 'Seleccionar todas (esta página)'), bulkDel, clearSel);
  let visible: string[] = [];
  function updateBulk() {
    for (const w of selected) if (!words.includes(w)) selected.delete(w);
    bulkDel.textContent = `Borrar seleccionadas (${selected.size})`;
    bulkDel.disabled = selected.size === 0;
    clearSel.hidden = selected.size === 0;
    allBox.checked = visible.length > 0 && visible.every((w) => selected.has(w));
    allBox.indeterminate = !allBox.checked && visible.some((w) => selected.has(w));
  }
  allBox.addEventListener('change', () => {
    for (const w of visible) {
      if (allBox.checked) selected.add(w);
      else selected.delete(w);
    }
    render();
  });
  clearSel.addEventListener('click', () => {
    selected.clear();
    render();
  });
  bulkDel.addEventListener('click', () => {
    const list = [...selected];
    if (!list.length) return;
    const shownNames = list.slice(0, 5).map((w) => `«${w}»`).join(', ') + (list.length > 5 ? ` y ${list.length - 5} más` : '');
    if (!deps.confirm(`¿Borrar ${list.length} ${list.length === 1 ? 'palabra' : 'palabras'} de tu diccionario? ${shownNames}`)) return;
    void saveWords((ws) => ws.filter((w) => !selected.has(w))).then(() => {
      selected.clear();
      render();
      say(`Borradas ${list.length} ${list.length === 1 ? 'palabra' : 'palabras'}.`);
    });
  });
  prevBtn.addEventListener('click', () => {
    page--;
    render();
  });
  nextBtn.addEventListener('click', () => {
    page++;
    render();
  });
  const newWord = h('input', { type: 'text', id: 'nueva', placeholder: 'Palabra nueva', autocomplete: 'off' });
  newWord.setAttribute('aria-label', 'Palabra nueva');
  const addForm = h('form', { className: 'fila' }, newWord, h('button', { type: 'submit', textContent: 'Agregar' }));
  const wordList = h('ul');
  const wordTitle = h('h2');
  filter.addEventListener('input', () => {
    page = 0;
    render();
  });
  addForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    void (async () => {
      const raw = newWord.value;
      // Reutiliza el diccionario propio: misma validación y sin duplicados.
      const dict = await openUserDict({ load: readWords, save: (w) => area.set({ [WORDS_KEY]: w }) });
      if (!(await dict.add(raw))) return say(`No se agregó «${raw.trim()}»: ya está o no es una palabra (solo letras, sin espacios).`, true);
      words = [...dict.words()];
      newWord.value = '';
      say(`Agregada «${raw.trim()}».`);
      render();
    })();
  });

  const langSelect = h('select', { id: 'idioma' });
  langSelect.setAttribute('aria-label', 'Idioma de corrección');
  for (const [code, { label }] of Object.entries(LANGS)) langSelect.append(h('option', { value: code, textContent: label }));
  langSelect.value = cleanLang((await area.get(LANG_KEY))[LANG_KEY]);
  langSelect.addEventListener('change', () => {
    const next: Lang = cleanLang(langSelect.value);
    void area.set({ [LANG_KEY]: next }).then(() => say(`Idioma: ${LANGS[next].label}.`));
  });

  // Nivel de corrección: estricto (todo) o suave (sin mayúscula obligatoria al empezar ni estilo).
  const levelSelect = h('select', { id: 'nivel' }, h('option', { value: 'estricto', textContent: 'Estricto: marca todo' }), h('option', { value: 'suave', textContent: 'Suave: sin mayúscula obligatoria al empezar ni detalles de estilo' }));
  levelSelect.setAttribute('aria-label', 'Nivel de corrección');
  levelSelect.value = cleanLevel((await area.get(LEVEL_KEY))[LEVEL_KEY]);
  levelSelect.addEventListener('change', () => {
    const next = cleanLevel(levelSelect.value);
    void area.set({ [LEVEL_KEY]: next }).then(() => say(next === 'suave' ? 'Corrección suave.' : 'Corrección estricta.'));
  });

  // Aviso de coherencia: es una regla más, así que apagarlo acá o desde la tarjeta es lo mismo.
  const senseBox = h('input', { type: 'checkbox', id: 'avisar-coherencia' });
  senseBox.addEventListener('change', () => {
    void (async () => {
      const rest = (await readList(RULES_OFF_KEY)).filter((v) => v !== RULE_SENTIDO);
      rulesOff = senseBox.checked ? rest : [...rest, RULE_SENTIDO];
      await area.set({ [RULES_OFF_KEY]: rulesOff });
      render();
      say(senseBox.checked ? 'Aviso de coherencia prendido.' : 'Aviso de coherencia apagado.');
    })();
  });

  // IA para reescribir: estado del modelo integrado del navegador y su descarga (necesita este clic).
  const aiState = h('p', { className: 'ayuda', id: 'ia-estado' });
  const aiBtn = h('button', { type: 'button', id: 'ia-descargar', textContent: 'Descargar modelo' });
  const showAi = async () => {
    const st = await aiStatus();
    aiBtn.hidden = st !== 'downloadable';
    aiState.textContent =
      st === 'available' ? 'Lista: seleccioná una frase en cualquier campo y tocá «✎ Reescribir».'
      : st === 'downloadable' ? 'Tu navegador tiene IA integrada, pero falta descargar el modelo (una sola vez, varios GB).'
      : st === 'downloading' ? 'Descargando el modelo…'
      : 'Este navegador no trae IA integrada. Reescribir funciona en Google Chrome 138 o más nuevo; Brave no la incluye. Lo demás (corrector y sinónimos) anda igual.';
  };
  aiBtn.addEventListener('click', () => {
    aiBtn.disabled = true;
    void downloadModel((pct) => (aiState.textContent = `Descargando el modelo… ${pct}%`))
      .then(showAi)
      .catch((err: unknown) => say(`No se pudo descargar el modelo: ${err instanceof Error ? err.message : String(err)}`, true))
      .finally(() => (aiBtn.disabled = false));
  });
  void showAi().catch(() => undefined);

  // Motor de IA: la de Chrome, o Qwen o Gemma locales (Ollama). Sirve para reescribir, parafrasear y la redacción completa.
  const engineSelect = h('select', { id: 'ia-motor' },
    h('option', { value: 'chrome', textContent: 'IA de Chrome (Gemini Nano)' }),
    h('option', { value: 'qwen', textContent: 'Qwen local (Ollama)' }),
    h('option', { value: 'gemma', textContent: 'Gemma 3 de Google, local y más liviano (Ollama)' }),
  );
  engineSelect.setAttribute('aria-label', 'Motor de IA');
  const modelSelect = h('select', { id: 'ia-modelo' });
  modelSelect.setAttribute('aria-label', 'Modelo local');
  const qwenState = h('p', { className: 'ayuda', id: 'ia-qwen-estado' });
  // Si falta algo, se instala desde acá: el modelo con un clic; Ollama, que es un programa, desde su página.
  const installBtn = h('button', { type: 'button', id: 'ia-instalar', hidden: true });
  const ollamaLink = h('a', { id: 'ia-bajar-ollama', href: OLLAMA_DOWNLOAD, target: '_blank', rel: 'noopener', textContent: '1. Descargar Ollama (gratis)' });
  const retryBtn = h('button', { type: 'button', id: 'ia-reintentar', textContent: '2. Ya lo instalé: buscar de nuevo' });
  const ollamaRow = h('div', { className: 'fila', id: 'ia-falta-ollama', hidden: true }, ollamaLink, retryBtn);
  let installing = false;
  const readChoice = async () => cleanChoice({ ...(await area.get(AI_ENGINE_KEY)), ...(await area.get(QWEN_MODEL_KEY)) });
  const showQwen = async (ask: boolean) => {
    const choice = await readChoice();
    engineSelect.value = choice.engine;
    // Mientras se instala, no se toca el avance que se está mostrando.
    if (installing) return;
    modelSelect.hidden = qwenState.hidden = choice.engine === 'chrome';
    installBtn.hidden = ollamaRow.hidden = true;
    if (choice.engine === 'chrome') return;
    const name = ENGINE_NAMES[choice.engine];
    if (!deps.ollama) return void (qwenState.textContent = `${name} no está disponible acá.`);
    if (ask && !(await deps.ollama.grant())) {
      qwenState.textContent = 'Sin permiso para hablar con Ollama: se sigue usando la IA de Chrome.';
      return;
    }
    const installed = await deps.ollama.models();
    const models = modelsFor(choice.engine, installed);
    modelSelect.hidden = !models.length;
    modelSelect.replaceChildren(...models.map((m) => h('option', { value: m, textContent: m })));
    if (!models.length) {
      // Ollama abierto pero sin modelos responde igual que cerrado para la lista: se pregunta aparte.
      const running = installed.length > 0 || (await deps.ollama.running?.()) === true;
      const { model, size } = SUGGESTED[choice.engine];
      if (running) {
        installBtn.hidden = !deps.ollama.pull;
        installBtn.textContent = `Instalar ${model} (gratis, ${size})`;
        qwenState.textContent = `No tenés ${name} instalado. Se baja una sola vez; mientras tanto se usa la IA de Chrome.`;
      } else {
        ollamaRow.hidden = false;
        qwenState.textContent = `No encuentro Ollama en esta compu (127.0.0.1:11434). ${name} lo necesita: es un programa gratis que corre la IA en tu PC. Mientras tanto se usa la IA de Chrome.`;
      }
      return;
    }
    const model = models.includes(choice.model) ? choice.model : models[0]!;
    modelSelect.value = model;
    if (model !== choice.model) await area.set({ [QWEN_MODEL_KEY]: model });
    qwenState.textContent = choice.engine === 'gemma' || /qwen/i.test(model)
      ? `Usando ${model} en tu compu. Si Ollama no está abierto, se usa la IA de Chrome.`
      : `Usando ${model} en tu compu (no encontré un modelo Qwen instalado). Si Ollama no está abierto, se usa la IA de Chrome.`;
  };
  engineSelect.addEventListener('change', () => {
    const next = cleanEngine(engineSelect.value);
    // El permiso se pide ya, con el clic: después el navegador no deja.
    const grant = next !== 'chrome' && deps.ollama ? deps.ollama.grant() : Promise.resolve(true);
    void grant
      .then((ok) => (ok ? area.set({ [AI_ENGINE_KEY]: next }) : undefined))
      .then(() => showQwen(false))
      .then(() => {
        const now = cleanEngine(engineSelect.value);
        say(now === 'chrome' ? 'La IA ahora usa la de Chrome.' : `La IA ahora usa ${ENGINE_NAMES[now]}.`);
      })
      .catch((err: unknown) => say(`No se pudo cambiar la IA: ${err instanceof Error ? err.message : String(err)}`, true));
  });
  installBtn.addEventListener('click', () => {
    void (async () => {
      const { engine } = await readChoice();
      if (engine === 'chrome' || !deps.ollama?.pull) return;
      const { model, size } = SUGGESTED[engine];
      installing = true;
      installBtn.disabled = engineSelect.disabled = true;
      const show = (pct: number) => (qwenState.textContent = `Instalando ${model} (${size})… ${pct}%. Dejá esta página abierta hasta que termine.`);
      show(0);
      try {
        await deps.ollama.pull(model, show);
        await area.set({ [QWEN_MODEL_KEY]: model });
        say(`Listo: ${model} quedó instalado.`);
      } catch (err) {
        say(`No se pudo instalar ${model}: ${err instanceof Error ? err.message : String(err)}`, true);
      } finally {
        installing = false;
        installBtn.disabled = engineSelect.disabled = false;
        await showQwen(false);
      }
    })();
  });
  retryBtn.addEventListener('click', () => void showQwen(true).catch(() => undefined));
  modelSelect.addEventListener('change', () => {
    void area.set({ [QWEN_MODEL_KEY]: modelSelect.value }).then(() => showQwen(false));
  });
  void showQwen(false).catch(() => undefined);

  const rulesOffList = h('ul');

  const sitesSec = await sitesSection(doc, area, say);
  const activeSec = await activeSitesSection(doc, area, say);


  // Lista con buscador, de a 10 por página, selección para borrar varias y edición en el lugar.
  type Entry = { key: string; label: string };
  type Managed = {
    search: string;
    noun: [string, string];
    entries: () => Entry[];
    remove: (keys: string[]) => Promise<void>;
    edit?: { value: (key: string) => string; save: (key: string, next: string) => Promise<string | null> };
  };
  const folded = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const managedList = (o: Managed) => {
    const sel = new Set<string>();
    let pg = 0;
    let shownNow: Entry[] = [];
    const search = h('input', { type: 'search', className: 'filtro', placeholder: `🔍 ${o.search}` });
    search.setAttribute('aria-label', o.search);
    const list = h('ul');
    const all = h('input', { type: 'checkbox', className: 'todas' });
    const del = h('button', { type: 'button', className: 'peligro borrar-seleccionadas' });
    const clear = h('button', { type: 'button', className: 'deseleccionar', textContent: 'Deseleccionar' });
    const bulkRow = h('div', { className: 'fila' }, h('label', { className: 'palabra' }, all, 'Seleccionar todas (esta página)'), del, clear);
    const prev = h('button', { type: 'button', className: 'anterior', textContent: '← Anterior' });
    const next = h('button', { type: 'button', className: 'siguiente', textContent: 'Siguiente →' });
    const info = h('span', { className: 'ayuda pagina' });
    const pagerRow = h('div', { className: 'fila paginas' }, prev, info, next);
    const count = (n: number) => `${n} ${n === 1 ? o.noun[0] : o.noun[1]}`;

    const row = (e: Entry) => {
      const box = h('input', { type: 'checkbox', className: 'marca', checked: sel.has(e.key) });
      box.setAttribute('aria-label', `Seleccionar «${e.label}»`);
      box.addEventListener('change', () => {
        if (box.checked) sel.add(e.key);
        else sel.delete(e.key);
        update();
      });
      const rm = h('button', { type: 'button', textContent: 'Borrar', className: 'borrar' });
      rm.setAttribute('aria-label', `Borrar «${e.label}»`);
      rm.addEventListener('click', () => void o.remove([e.key]).then(() => say(`Borrado: ${e.label}.`)));
      const li = h('li', {}, h('label', { className: 'palabra' }, box, h('span', { className: 'texto', textContent: e.label })));
      const actions = h('span', { className: 'acciones' });
      if (o.edit) {
        const edit = o.edit;
        const ed = h('button', { type: 'button', textContent: 'Editar', className: 'borrar editar' });
        ed.setAttribute('aria-label', `Editar «${e.label}»`);
        ed.addEventListener('click', () => {
          const input = h('input', { type: 'text', value: edit.value(e.key), className: 'edicion', autocomplete: 'off' });
          input.setAttribute('aria-label', `Nuevo valor para «${e.label}»`);
          const ok = h('button', { type: 'button', textContent: 'Guardar', className: 'borrar' });
          const cancel = h('button', { type: 'button', textContent: 'Cancelar', className: 'borrar' });
          const save = () =>
            void (async () => {
              const err = await edit.save(e.key, input.value.trim());
              if (err) return say(err, true);
              sel.delete(e.key);
              render();
            })();
          ok.addEventListener('click', save);
          cancel.addEventListener('click', () => render());
          input.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') save();
            if (ev.key === 'Escape') render();
          });
          li.replaceChildren(input, h('span', { className: 'acciones' }, ok, cancel));
          input.focus();
          input.select();
        });
        actions.append(ed);
      }
      actions.append(rm);
      li.append(actions);
      return li;
    };

    function update() {
      const keys = new Set(o.entries().map((e) => e.key));
      for (const k of sel) if (!keys.has(k)) sel.delete(k);
      del.textContent = `Borrar seleccionadas (${sel.size})`;
      del.disabled = sel.size === 0;
      clear.hidden = sel.size === 0;
      all.checked = shownNow.length > 0 && shownNow.every((e) => sel.has(e.key));
      all.indeterminate = !all.checked && shownNow.some((e) => sel.has(e.key));
    }
    function draw() {
      const entries = o.entries();
      const q = folded(search.value.trim());
      const shown = q ? entries.filter((e) => folded(e.label).includes(q)) : entries;
      const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
      pg = Math.min(Math.max(pg, 0), pages - 1);
      const start = pg * PER_PAGE;
      shownNow = shown.slice(start, start + PER_PAGE);
      list.replaceChildren(...shownNow.map(row));
      if (!shown.length && q) list.replaceChildren(h('li', {}, h('span', { className: 'ayuda', textContent: `No hay nada con «${search.value.trim()}».` })));
      search.hidden = entries.length === 0;
      bulkRow.hidden = shown.length === 0;
      pagerRow.hidden = shown.length <= PER_PAGE;
      prev.disabled = pg === 0;
      next.disabled = pg >= pages - 1;
      info.textContent = shown.length ? `${start + 1}–${Math.min(start + PER_PAGE, shown.length)} de ${shown.length} · página ${pg + 1} de ${pages}` : '';
      update();
    }
    search.addEventListener('input', () => {
      pg = 0;
      draw();
    });
    prev.addEventListener('click', () => {
      pg--;
      draw();
    });
    next.addEventListener('click', () => {
      pg++;
      draw();
    });
    all.addEventListener('change', () => {
      for (const e of shownNow) {
        if (all.checked) sel.add(e.key);
        else sel.delete(e.key);
      }
      draw();
    });
    clear.addEventListener('click', () => {
      sel.clear();
      draw();
    });
    del.addEventListener('click', () => {
      const keys = [...sel];
      if (!keys.length) return;
      const labels = new Map(o.entries().map((e) => [e.key, e.label]));
      const names = keys.slice(0, 5).map((k) => `«${labels.get(k) ?? k}»`).join(', ') + (keys.length > 5 ? ` y ${keys.length - 5} más` : '');
      if (!deps.confirm(`¿Borrar ${count(keys.length)}? ${names}`)) return;
      void o.remove(keys).then(() => {
        sel.clear();
        render();
        say(`Borradas ${count(keys.length)}.`);
      });
    });
    return { nodes: [search, bulkRow, list, pagerRow], draw };
  };

  // Aprendido por contexto
  const fixes = managedList({
    search: 'Buscar corrección…',
    noun: ['corrección', 'correcciones'],
    entries: () => Object.entries(learned.fixes).map(([k, c]) => ({ key: k, label: describeFix(k, c) })).sort((a, b) => a.label.localeCompare(b.label, 'es')),
    remove: (keys) => saveLearned((l) => keys.reduce(removeFix, l)),
    edit: {
      value: (k) => learned.fixes[k] ?? '',
      async save(k, next) {
        if (!VALID.test(next)) return `«${next}» no es una palabra (solo letras, sin espacios).`;
        await saveLearned((l) => ({ ...l, fixes: { ...l.fixes, [k]: next.toLowerCase() } }));
        say(`Ahora: ${describeFix(k, next.toLowerCase())}.`);
        return null;
      },
    },
  });
  // Aprendido mientras escribís: solo conteos, con borrado por sección.
  const typoCount = h('p', { id: 'typos', className: 'ayuda' });
  const bigramCount = h('p', { id: 'bigramas', className: 'ayuda' });
  const clearSection = (id: string, label: string, change: (l: Learned) => Learned) => {
    const btn = h('button', { type: 'button', id, textContent: label });
    btn.addEventListener('click', () => void saveLearned(change));
    return btn;
  };
  const clearTypos = clearSection('borrar-typos', 'Borrar typos', (l) => ({ ...l, typos: {} }));
  const clearBigrams = clearSection('borrar-bigramas', 'Borrar bigramas', (l) => ({ ...l, bigrams: {} }));

  // Archivo
  const exportBtn = h('button', { type: 'button', id: 'exportar', textContent: 'Exportar JSON' });
  exportBtn.addEventListener('click', () => {
    deps.download('correctorcillo-diccionario.json', JSON.stringify(exportData(words, learned), null, 2));
    say('Exportado.');
  });
  const importInput = h('input', { type: 'file', id: 'importar', accept: 'application/json,.json' });
  importInput.addEventListener('change', () => {
    const file = importInput.files?.[0];
    if (!file) return;
    void (async () => {
      try {
        let raw: unknown;
        try {
          raw = JSON.parse(await file.text());
        } catch {
          throw new Error('El archivo no es JSON válido.');
        }
        const inc = parseImport(raw);
        const merged = mergeImport({ userWords: await readWords(), learned: await readLearned() }, inc);
        await area.set({ [WORDS_KEY]: merged.userWords, [LEARNED_KEY]: merged.learned });
        ({ userWords: words, learned } = merged);
        render();
        say(
          `Importado: ${inc.userWords.length} palabras, ${Object.keys(inc.learned.fixes).length} correcciones, ` +
            `${inc.learned.accepted.length} pares aceptados, ${Object.keys(inc.learned.typos ?? {}).length} typos frecuentes ` +
            `y ${Object.keys(inc.learned.bigrams ?? {}).length} bigramas locales.`,
        );
      } catch (err) {
        say(`No se pudo importar: ${err instanceof Error ? err.message : String(err)}`, true);
      } finally {
        importInput.value = '';
      }
    })();
  });
  const clearBtn = h('button', { type: 'button', id: 'borrar-todo', className: 'peligro', textContent: 'Borrar todo' });
  clearBtn.addEventListener('click', () => {
    if (!deps.confirm('¿Borrar todas tus palabras y todo lo aprendido? No se puede deshacer (salvo que tengas una exportación).')) return;
    void (async () => {
      words = [];
      learned = emptyLearned();
      await area.set({ [WORDS_KEY]: words, [LEARNED_KEY]: learned });
      render();
      say('Se borró todo.');
    })();
  });

  // ---- Cuenta de Google: entrar y copia automática en tu Drive ----
  type Reply = { ok?: boolean; error?: string; email?: string; state?: SyncState };
  const google = (msg: object): Promise<Reply> => (deps.google ? (deps.google(msg) as Promise<Reply>) : Promise.resolve({ ok: false, error: 'Sin conexión con la extensión.' }));
  const accountBox = h('div', { className: 'cuenta' });
  const drawAccount = async () => {
    const acc = (await area.get(ACCOUNT_KEY))[ACCOUNT_KEY] as { email?: string } | null | undefined;
    const st = ((await area.get(SYNC_STATE_KEY))[SYNC_STATE_KEY] ?? { last: 0, error: '' }) as SyncState;
    if (!acc?.email) {
      const login = h('button', { type: 'button', className: 'principal', id: 'entrar-google', textContent: 'Entrar con Google' });
      login.addEventListener('click', () =>
        void (async () => {
          say('Elegí tu cuenta en la ventana de Google…');
          const r = await google({ type: 'googleLogin' });
          if (!r.ok) return say(r.error ?? 'No se pudo entrar.', true);
          say(r.state?.error ? r.state.error : `Listo: entraste como ${r.email}. Tus datos quedan copiados en tu Google Drive.`, !!r.state?.error);
          // Lo que vino de Drive (palabras, ajustes) se ve recargando.
          if (deps.reload) setTimeout(deps.reload, 1500);
          else await drawAccount();
        })(),
      );
      accountBox.replaceChildren(
        h('div', { className: 'fila' }, login),
        h('p', { className: 'ayuda', textContent: 'Entrá con tu cuenta de Google y todo (tu diccionario, lo aprendido, ajustes, plantillas, feriados y cuentas de contactos) se guarda solo en tu propio Google Drive, en una carpeta privada de la extensión. En otra compu entrás con la misma cuenta y aparece todo. Nadie más ve esos datos: no pasan por ningún servidor nuestro.' }),
      );
      return;
    }
    const when = st.last ? new Date(st.last).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : 'todavía no';
    const syncBtn = h('button', { type: 'button', id: 'copiar-ahora', textContent: 'Hacer copia ahora' });
    syncBtn.addEventListener('click', () =>
      void (async () => {
        say('Copiando a tu Google Drive…');
        const r = await google({ type: 'syncNow', interactive: true });
        const e = r.state?.error || (!r.ok ? (r.error ?? 'No se pudo.') : '');
        say(e || 'Copia hecha.', !!e);
        await drawAccount();
      })(),
    );
    const logout = h('button', { type: 'button', className: 'peligro', id: 'salir-google', textContent: 'Salir' });
    logout.addEventListener('click', () =>
      void (async () => {
        if (!deps.confirm('¿Salir de Google? Tus datos quedan en esta compu y en tu Drive; solo deja de copiarse.')) return;
        await google({ type: 'googleLogout' });
        say('Saliste de Google.');
        await drawAccount();
      })(),
    );
    accountBox.replaceChildren(
      h('p', {}, 'Entraste como ', h('b', { textContent: acc.email })),
      h('p', { className: st.error ? 'ayuda error' : 'ayuda', textContent: st.error ? `⚠ ${st.error}` : `Última copia en tu Google Drive: ${when}. Se copia sola cada vez que cambiás algo.` }),
      h('div', { className: 'fila' }, syncBtn, logout),
    );
  };
  await drawAccount();

  const section = (id: string, ...kids: Array<Node | string>) => h('section', { id }, ...kids);
  doc.body.replaceChildren(
    h('main', {},
      h('p', { className: 'ayuda-link' }, h('a', { id: 'abrir-ayuda', href: 'ayuda.html', target: '_blank', textContent: '❓ Ayuda' })),
      h('h1', { textContent: 'Navaja Suiza' }),
      h('p', { className: 'fila' }, h('a', { className: 'boton', id: 'abrir-bloqueador', href: 'bloqueador.html', target: '_blank', textContent: '🛡️ Bloqueador de anuncios' })),
      h('p', { className: 'fila' }, h('a', { className: 'boton', id: 'abrir-herramientas', href: 'herramientas.html', target: '_blank', textContent: '🌐 Traducir, resumir, revisar errores y sentido, parafrasear y reformular' })),
      h('p', { className: 'fila' }, h('a', { className: 'boton', id: 'abrir-plantillas', href: 'plantillas.html', target: '_blank', textContent: '📋 Plantillas de mensajes (LinkedIn, Gmail, WhatsApp)' })),
      pasteSection(doc, {
        grant: async (url) => (await deps.grantSite?.(url)) ?? true,
        async open(r: ToolRequest) {
          await area.set({ [TOOL_KEY]: r });
          await deps.openTools?.(r.modo);
        },
      }),
      status,
      section('google', h('h2', { textContent: 'Cuenta de Google' }), accountBox),
      section('palabras', wordTitle, addForm, filter, bulk, wordList, pager),
      section('idioma-sec', h('h2', { textContent: 'Idioma' }),
        h('div', { className: 'fila' }, langSelect),
        h('p', { className: 'ayuda', textContent: 'Español (Rioplatense) es el completo: ortografía, contexto, signos, comas y gramática. Inglés y portugués revisan ortografía, espacios y puntuación. Con «+ Inglés (Estados Unidos)» las palabras en inglés no se marcan como error.' }),
      ),
      section('nivel-sec', h('h2', { textContent: 'Nivel de corrección' }),
        h('div', { className: 'fila' }, levelSelect),
        h('p', { className: 'ayuda', textContent: 'Estricto marca todo, incluida la mayúscula al empezar un texto, un párrafo o después de un punto. Suave es para chats y mensajes informales: no exige esa mayúscula (ni la pone en las sugerencias) y no marca detalles de estilo como espacios dobles. La ortografía, los acentos y la gramática se revisan igual.' }),
        h('div', { className: 'fila' }, h('label', {}, senseBox, ' Avisar si lo que escribo no es coherente (con IA)')),
        h('p', { className: 'ayuda', textContent: 'Marca con una línea violeta lo que se contradice, no se sigue de lo anterior o no tiene sentido. Aparece unos segundos después de dejar de escribir.' }),
      ),
      section('ia', h('h2', { textContent: 'Reescribir con IA' }), aiState, h('div', { className: 'fila' }, aiBtn),
        h('p', { className: 'ayuda', textContent: 'Usa la IA que trae el navegador y corre en tu compu: el texto no se manda a ningún servidor. Sinónimos: doble clic sobre una palabra.' }),
        h('h3', { textContent: 'Motor de IA' }),
        h('div', { className: 'fila' }, engineSelect, modelSelect),
        qwenState,
        installBtn,
        ollamaRow,
        h('p', { className: 'ayuda', textContent: 'Qwen y Gemma locales usan un modelo que tenés instalado con Ollama en esta compu: el texto tampoco sale de tu PC. Gemma 3 (de Google) es más liviano. Sirven para reescribir, parafrasear y la redacción completa. La traducción sigue con la IA de Chrome.' }),
      ),
      h('section', { id: 'aprendido' },
        h('h2', { textContent: 'Aprendido por contexto' }),
        h('p', { className: 'ayuda', textContent: 'Se llena sola mientras escribís: no tenés que hacer nada. Entrá solo si querés borrar o corregir algo que aprendió mal.' }),
        section('correcciones', h('h3', { textContent: 'Correcciones' }),
          h('p', { className: 'ayuda', textContent: 'Cuando corregiste una palabra según la anterior, la recuerda. Por ejemplo, después de «igual» elegiste «ahí» para «ahi»: la próxima vez te ofrece primero esa corrección. Con «Editar» cambiás la corrección.' }),
          ...fixes.nodes),
      ),
      h('section', { id: 'reglas' },
        h('h2', { textContent: 'Reglas de gramática y estilo' }),
        section('reglas-apagadas', h('h3', { textContent: 'Reglas desactivadas' }), h('p', { className: 'ayuda', textContent: 'Borrala de la lista para que vuelva a revisar.' }), rulesOffList),
      ),
      activeSec,
      sitesSec,
      section('uso', h('h2', { textContent: 'Aprendido mientras escribís' }),
        h('div', { className: 'fila' }, typoCount, clearTypos),
        h('div', { className: 'fila' }, bigramCount, clearBigrams),
      ),
      section('archivo', h('h2', { textContent: 'Copia en archivo' }),
        h('div', { className: 'fila' }, exportBtn, h('label', { className: 'boton' }, 'Importar JSON', importInput), clearBtn),
        h('p', { className: 'ayuda', textContent: 'Importar suma lo del archivo a lo que ya tenés; no reemplaza nada.' }),
      ),
    ),
  );

  function render() {
    const shown = listWords(words, filter.value);
    wordTitle.textContent = `Mi diccionario (${words.length} ${words.length === 1 ? 'palabra' : 'palabras'})`;
    const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
    page = Math.min(Math.max(page, 0), pages - 1);
    const from = page * PER_PAGE;
    visible = shown.slice(from, from + PER_PAGE);
    wordList.replaceChildren(...visible.map(wordItem));
    bulk.hidden = !shown.length;
    updateBulk();
    prevBtn.disabled = page === 0;
    nextBtn.disabled = page >= pages - 1;
    pager.hidden = shown.length <= PER_PAGE;
    pageInfo.textContent = shown.length
      ? `${from + 1}–${Math.min(from + PER_PAGE, shown.length)} de ${shown.length}${filter.value.trim() ? ' encontradas' : ''} · página ${page + 1} de ${pages}`
      : '';
    if (!shown.length && filter.value.trim()) wordList.replaceChildren(h('li', {}, h('span', { className: 'ayuda', textContent: `No hay palabras con «${filter.value.trim()}».` })));
    fixes.draw();
    typoCount.textContent = `Typos frecuentes: ${Object.keys(learned.typos ?? {}).length}`;
    bigramCount.textContent = `Bigramas locales: ${Object.keys(learned.bigrams ?? {}).length}`;
    senseBox.checked = !rulesOff.includes(RULE_SENTIDO);
    rulesOffList.replaceChildren(...[...rulesOff].sort().map((r) => item(`${r}: ${ruleMessage(r) ?? ''}`, () => void saveList(RULES_OFF_KEY, r))));
  }
  render();
}

function browserDeps(doc: Document): Deps {
  return {
    confirm: (msg) => doc.defaultView?.confirm(msg) ?? false,
    google: (msg) => chrome.runtime.sendMessage(msg),
    reload: () => doc.defaultView?.location.reload(),
    openTools: async (modo) => void (await chrome.tabs.create({ url: chrome.runtime.getURL(`herramientas.html#${modo}`) })),
    grantSite: (url) => chrome.permissions.request({ origins: [`${url.origin}/*`] }),
    ollama: {
      grant: () => chrome.permissions.request({ origins: OLLAMA_ORIGINS }),
      running: () => ollamaRunning(),
      models: () => ollamaModels(),
      pull: (model, onProgress) => pullModel(model, onProgress),
    },
    download(name, json) {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = Object.assign(doc.createElement('a'), { href: url, download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };
}
