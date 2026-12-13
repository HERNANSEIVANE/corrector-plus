// Bloqueador de anuncios, del lado del fondo: prende las listas elegidas, carga los filtros propios y los
// sitios permitidos, y le contesta a cada página qué tiene que ocultar.
import {
  BLOCK_ALLOW_KEY, BLOCK_FILTERS_KEY, BLOCK_KEY, cleanFilters, cleanSettings, enabledLists, hideFilter, isBlockerRule, LIST_IDS, ownRules, parseAllowed,
  type BlockSettings, type ListId,
} from './bloqueo';
import { emptyCosmetic, exceptionsFor, selectorsFor, type Cosmetic } from './filtros';
import { cleanHost, isOff } from './sitios';

type State = { settings: BlockSettings; sites: string[]; filters: string[]; own: Cosmetic };

async function read(): Promise<State> {
  const r = await chrome.storage.local.get(null);
  const settings = cleanSettings(r[BLOCK_KEY]);
  const sites = parseAllowed(r[BLOCK_ALLOW_KEY]);
  const filters = cleanFilters(r[BLOCK_FILTERS_KEY]);
  return { settings, sites, filters, own: ownRules(settings, sites, filters).cosmetic };
}

// Los selectores de cada lista se leen del paquete la primera vez que hacen falta.
const cosmetics = new Map<ListId, Promise<Cosmetic>>();
const cosmeticOf = (id: ListId): Promise<Cosmetic> => {
  let c = cosmetics.get(id);
  if (!c) {
    c = fetch(chrome.runtime.getURL(`filtros/${id}.cos.json`))
      .then((r) => r.json() as Promise<Cosmetic>)
      .catch((err: unknown) => {
        console.warn('[navaja-suiza] no se pudo leer la lista', id, err);
        cosmetics.delete(id);
        return emptyCosmetic();
      });
    cosmetics.set(id, c);
  }
  return c;
};

export function startBlocker(refreshMenus: () => void): { menu(): Promise<boolean> } {
  let state = read();

  // Deja en Chrome lo que dice la configuración. Devuelve el error, si lo hubo, para mostrarlo.
  const apply = async (): Promise<string> => {
    const dnr = chrome.declarativeNetRequest;
    if (!dnr?.updateEnabledRulesets) return 'Este navegador no permite bloquear.';
    const s = await state;
    const on = enabledLists(s.settings);
    try {
      await dnr.updateEnabledRulesets({ enableRulesetIds: on, disableRulesetIds: LIST_IDS.filter((id) => !on.includes(id)) });
      const old = (await dnr.getDynamicRules!()).map((r) => r.id).filter(isBlockerRule);
      await dnr.updateDynamicRules({ removeRuleIds: old, addRules: ownRules(s.settings, s.sites, s.filters).rules });
      await dnr.setExtensionActionOptions?.({ displayActionCountAsBadgeText: s.settings.activo && s.settings.contador });
      return '';
    } catch (err) {
      console.warn('[navaja-suiza] no se pudo aplicar el bloqueo', err);
      return err instanceof Error ? err.message : String(err);
    }
  };
  void apply();
  chrome.runtime.onInstalled.addListener(() => void apply());
  chrome.runtime.onStartup.addListener(() => void apply());

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !(changes[BLOCK_KEY] || changes[BLOCK_ALLOW_KEY] || changes[BLOCK_FILTERS_KEY])) return;
    state = read();
    void apply();
    if (changes[BLOCK_KEY]) refreshMenus();
  });

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg?.type === 'bloqueo-css') {
      void (async () => {
        const s = await state;
        const from = sender as { tab?: { url?: string }; url?: string };
        const page = cleanHost(from.tab?.url ?? from.url ?? '');
        if (!s.settings.activo || isOff(page, s.sites)) return sendResponse({ ok: true, activo: false, selectors: [] });
        const host = typeof msg.host === 'string' ? msg.host : '';
        const keys = Array.isArray(msg.keys) ? (msg.keys as unknown[]).filter((k): k is string => typeof k === 'string').slice(0, 5000) : [];
        const lists = [...(await Promise.all(enabledLists(s.settings).map(cosmeticOf))), s.own];
        // Una excepción de cualquier lista (o propia) vale para todas.
        const exceptions = new Set(lists.flatMap((c) => exceptionsFor(host, c)));
        const selectors = [...new Set(lists.flatMap((c) => selectorsFor(host, c, keys)))].filter((x) => !exceptions.has(x));
        sendResponse({ ok: true, activo: true, selectors });
      })();
      return true;
    }
    if (msg?.type === 'bloqueo-agregar' && typeof msg.host === 'string' && typeof msg.selector === 'string') {
      void (async () => {
        const filter = hideFilter(msg.host as string, msg.selector as string);
        if (!filter) return sendResponse({ ok: false });
        const filters = cleanFilters((await chrome.storage.local.get(BLOCK_FILTERS_KEY))[BLOCK_FILTERS_KEY]);
        if (!filters.includes(filter)) await chrome.storage.local.set({ [BLOCK_FILTERS_KEY]: [...filters, filter] });
        sendResponse({ ok: true, filter });
      })();
      return true;
    }
    if (msg?.type === 'bloqueo-aplicar') {
      void (async () => {
        state = read();
        sendResponse({ ok: true, error: await apply() });
      })();
      return true;
    }
  });

  return { menu: async () => {
    const s = (await state).settings;
    return s.activo && s.menu;
  } };
}
