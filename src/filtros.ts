// Filtros con la sintaxis de EasyList (la de los bloqueadores de terceros) convertidos a lo que entiende Chrome:
// reglas de red (declarativeNetRequest) y selectores de CSS para ocultar partes de una página.
// Lo usa el armado de las listas que vienen con la extensión y «Mis filtros» de la configuración.

export type Condition = {
  urlFilter?: string;
  regexFilter?: string;
  requestDomains?: string[];
  initiatorDomains?: string[];
  excludedInitiatorDomains?: string[];
  resourceTypes?: string[];
  excludedResourceTypes?: string[];
  domainType?: 'thirdParty' | 'firstParty';
  isUrlFilterCaseSensitive?: boolean;
};
export type Rule = { id: number; priority: number; action: { type: 'block' | 'allow' | 'allowAllRequests' }; condition: Condition };
type Draft = Omit<Rule, 'id'>;

export type Parsed =
  | { kind: 'red'; rule: Draft; domain?: string }
  | { kind: 'ocultar'; selector: string; domains: string[]; except: string[]; exception: boolean }
  | { kind: 'sin-ocultar'; domain: string; generic: boolean }
  | { kind: 'nada'; why: 'comentario' | 'no-soportado' | 'invalido' };

// Selectores para ocultar. g: en todos los sitios, por la clase o el id con que empiezan («.x», «#x») y,
// en «*», los que no empiezan así. s: solo en esos sitios. x: excepciones por sitio («» = en todos).
// gh/eh: sitios donde no se ocultan los generales / ninguno.
export type Cosmetic = { g: Record<string, string[]>; s: Record<string, string[]>; x: Record<string, string[]>; gh: string[]; eh: string[] };
export const emptyCosmetic = (): Cosmetic => ({ g: {}, s: {}, x: {}, gh: [], eh: [] });

const TYPES: Record<string, string> = {
  script: 'script', image: 'image', stylesheet: 'stylesheet', css: 'stylesheet', object: 'object', xmlhttprequest: 'xmlhttprequest', xhr: 'xmlhttprequest',
  subdocument: 'sub_frame', frame: 'sub_frame', ping: 'ping', beacon: 'ping', websocket: 'websocket', media: 'media', font: 'font', other: 'other',
};
const ALL_TYPES = ['main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object', 'xmlhttprequest', 'ping', 'media', 'websocket', 'other'];
const DOMAIN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const OPTIONS = /\$(~?[a-z0-9_-]+(?:=[^,\s]+)?(?:,~?[a-z0-9_-]+(?:=[^,\s]+)?)*)$/i;
// Lo que el motor de expresiones de Chrome (RE2) no acepta, o le resulta demasiado pesado: repeticiones largas
// y «.*» con muchas alternativas (probado con isRegexSupported).
const BAD_REGEX = /\(\?[=!<]|\\[1-9]|\\[bB]\b|\(\?P?<|\{\d{2,}|\{\d+,\d{2,}\}|\.\*.*\(.*\|.*\|/;
// Selectores que no son CSS: los entienden solo algunos bloqueadores de terceros, con código propio.
const NOT_CSS = /:-abp-(?:contains|properties)|:has-text|:contains\(|:xpath|:matches-|:upward|:remove\(|:style\(|:watch-attr|:min-text-length|:others|\+js\(|:nth-ancestor|:if(?:-not)?\(/;

const nada = (why: 'comentario' | 'no-soportado' | 'invalido'): Parsed[] => [{ kind: 'nada', why }];

// «amazon.*»: el sitio en cualquier país. Vale solo para ocultar (las reglas de red de Chrome no lo aceptan).
const ANY_TLD = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.\*$/;

function splitDomains(raw: string, sep: string, anyTld = false): { yes: string[]; no: string[]; bad: boolean } {
  const yes: string[] = [];
  const no: string[] = [];
  let bad = false;
  for (const part of raw.toLowerCase().split(sep)) {
    const d = part.trim();
    if (!d) continue;
    const neg = d.startsWith('~');
    const name = neg ? d.slice(1) : d;
    if (!DOMAIN.test(name) && !(anyTld && ANY_TLD.test(name))) {
      bad = true;
      continue;
    }
    (neg ? no : yes).push(name);
  }
  return { yes, no, bad };
}

function parseCosmetic(domains: string, mark: string, selector: string): Parsed[] {
  if (mark !== '##' && mark !== '#@#' && mark !== '#?#' && mark !== '#@?#') return nada('no-soportado');
  let sel = selector.trim();
  if (!sel || sel.startsWith('^') || sel.startsWith('+js') || NOT_CSS.test(sel)) return nada('no-soportado');
  sel = sel.replaceAll(':-abp-has(', ':has(');
  if (sel.includes('{') || sel.includes('}')) return nada('invalido');
  const d = splitDomains(domains, ',', true);
  // Un sitio que no se entiende (comodines, por ejemplo): se saltea ese sitio. Si no queda ninguno, el filtro entero.
  if (d.bad && !d.yes.length) return nada('no-soportado');
  return [{ kind: 'ocultar', selector: sel, domains: d.yes, except: d.no, exception: mark.includes('@') }];
}

// «||sitio.com^» o «|https://sitio.com/» → «sitio.com».
function plainDomain(pattern: string): string {
  const m = /^\|\|([a-z0-9.-]+)\^?$/.exec(pattern) ?? /^\|?https?:\/\/([a-z0-9.-]+)\/?\^?$/.exec(pattern);
  return m && DOMAIN.test(m[1]!) ? m[1]! : '';
}

export function parseFilter(line: string): Parsed[] {
  let s = line.trim();
  if (!s || s.startsWith('!') || (s.startsWith('[') && s.endsWith(']'))) return nada('comentario');
  const cos = /^([^#\s/|@$]*)(#@?[?$%]?#)(.+)$/.exec(s);
  if (cos) return parseCosmetic(cos[1]!, cos[2]!, cos[3]!);

  const allow = s.startsWith('@@');
  if (allow) s = s.slice(2);
  const cond: Condition = {};
  const types = new Set<string>();
  const notTypes = new Set<string>();
  let document = false;
  let elemhide = false;
  let generichide = false;
  let popupOnly = false;
  const om = OPTIONS.exec(s);
  if (om && !/^\/.*\/$/.test(s)) {
    s = s.slice(0, om.index);
    for (const raw of om[1]!.split(',')) {
      const eq = raw.indexOf('=');
      const neg = raw.startsWith('~');
      const name = (eq < 0 ? raw : raw.slice(0, eq)).replace(/^~/, '').toLowerCase();
      const value = eq < 0 ? '' : raw.slice(eq + 1);
      if (name in TYPES) (neg ? notTypes : types).add(TYPES[name]!);
      else if (name === 'third-party' || name === '3p') cond.domainType = neg ? 'firstParty' : 'thirdParty';
      else if (name === 'first-party' || name === '1p') cond.domainType = neg ? 'thirdParty' : 'firstParty';
      else if (name === 'domain' || name === 'from') {
        const d = splitDomains(value, '|');
        if (d.bad && !d.yes.length) return nada('no-soportado');
        if (d.yes.length) cond.initiatorDomains = d.yes;
        if (d.no.length) cond.excludedInitiatorDomains = d.no;
      } else if (name === 'match-case') cond.isUrlFilterCaseSensitive = true;
      else if (name === 'document' || name === 'doc') {
        if (neg) notTypes.add('main_frame');
        else document = true;
      } else if (name === 'all') for (const t of ALL_TYPES) types.add(t);
      else if ((name === 'elemhide' || name === 'ehide') && allow && !neg) elemhide = true;
      else if ((name === 'generichide' || name === 'ghide') && allow && !neg) generichide = true;
      else if (name === 'popup' && !neg) popupOnly = true;
      else if (name === 'important') continue;
      else return nada('no-soportado');
    }
  }

  const out: Parsed[] = [];
  if (elemhide || generichide || (allow && document)) {
    const d = plainDomain(s.toLowerCase());
    if (d) out.push({ kind: 'sin-ocultar', domain: d, generic: !elemhide && !document });
    if (!document && !types.size) return out.length ? out : nada('no-soportado');
  }
  if (popupOnly && !types.size && !document) return nada('no-soportado');

  // El patrón.
  const rx = /^\/(.+)\/$/.exec(s);
  let domain: string | undefined;
  if (rx) {
    if (BAD_REGEX.test(rx[1]!) || rx[1]!.length > 300 || /[^\x20-\x7e]/.test(rx[1]!)) return nada('no-soportado');
    try {
      new RegExp(rx[1]!);
    } catch {
      return nada('invalido');
    }
    cond.regexFilter = rx[1]!;
  } else {
    let p = s.replace(/\*+/g, '*').replace(/^\*/, '').replace(/\*$/, '');
    if (p.startsWith('||*')) p = p.slice(2);
    if (/[^\x21-\x7e]/.test(p)) return nada('no-soportado');
    if (p === '|' || p === '||' || p === '^') return nada('invalido');
    if (p) {
      if (p.replace(/[|^*]/g, '').length < 3) return nada('invalido');
      const d = /^\|\|([a-z0-9.-]+)\^$/i.exec(p);
      if (d && DOMAIN.test(d[1]!.toLowerCase()) && !cond.isUrlFilterCaseSensitive) domain = d[1]!.toLowerCase();
      else cond.urlFilter = p;
    } else if (!cond.initiatorDomains?.length) return nada('invalido');
  }

  if (allow && document) {
    out.push({ kind: 'red', rule: { priority: 1, action: { type: 'allowAllRequests' }, condition: { ...withDomain(cond, domain), resourceTypes: ['main_frame', 'sub_frame'] } } });
    return out;
  }
  if (document) types.add('main_frame');
  if (types.size) cond.resourceTypes = [...types].filter((t) => !notTypes.has(t));
  else if (notTypes.size) cond.excludedResourceTypes = [...new Set([...notTypes, 'main_frame'])];
  if (cond.resourceTypes && !cond.resourceTypes.length) return nada('invalido');
  out.push({ kind: 'red', rule: { priority: 1, action: { type: allow ? 'allow' : 'block' }, condition: cond }, domain });
  return out;
}

const withDomain = (cond: Condition, domain?: string): Condition => (domain ? { ...cond, requestDomains: [domain] } : cond);

export type Compiled = { rules: Rule[]; cosmetic: Cosmetic; filters: number; skipped: number };

// La clase o el id con que empieza un selector simple: sirve para mandar a cada página solo los que le tocan.
export function selectorKey(selector: string): string {
  const m = /^([.#][\w-]+)/.exec(selector);
  return m && !selector.includes(',') ? m[1]! : '*';
}

const push = (map: Record<string, string[]>, key: string, value: string) => {
  const list = (map[key] ??= []);
  if (!list.includes(value)) list.push(value);
};

export function compile(lines: Iterable<string>, firstId = 1): Compiled {
  const cosmetic = emptyCosmetic();
  const single: Draft[] = [];
  // Los «||sitio^» con las mismas condiciones van juntos en una sola regla.
  const groups = new Map<string, { rule: Draft; domains: Set<string> }>();
  const seen = new Set<string>();
  let filters = 0;
  let skipped = 0;
  for (const line of lines) {
    for (const p of parseFilter(line)) {
      if (p.kind === 'nada') {
        if (p.why !== 'comentario') skipped++;
        continue;
      }
      filters++;
      if (p.kind === 'sin-ocultar') {
        const list = p.generic ? cosmetic.gh : cosmetic.eh;
        if (!list.includes(p.domain)) list.push(p.domain);
      } else if (p.kind === 'ocultar') {
        if (p.exception) {
          if (p.domains.length) for (const d of p.domains) push(cosmetic.x, d, p.selector);
          else push(cosmetic.x, '', p.selector);
        } else {
          if (p.domains.length) for (const d of p.domains) push(cosmetic.s, d, p.selector);
          else push(cosmetic.g, selectorKey(p.selector), p.selector);
          for (const d of p.except) push(cosmetic.x, d, p.selector);
        }
      } else if (p.domain) {
        const key = JSON.stringify(p.rule);
        let g = groups.get(key);
        if (!g) groups.set(key, (g = { rule: p.rule, domains: new Set() }));
        g.domains.add(p.domain);
      } else {
        const key = JSON.stringify(p.rule);
        if (seen.has(key)) continue;
        seen.add(key);
        single.push(p.rule);
      }
    }
  }
  const rules: Rule[] = [];
  let id = firstId;
  for (const g of groups.values()) rules.push({ id: id++, ...g.rule, condition: { ...g.rule.condition, requestDomains: [...g.domains].sort() } });
  for (const r of single) rules.push({ id: id++, ...r });
  return { rules, cosmetic, filters, skipped };
}

// «www.amazon.com.ar» → amazon.com.ar, com.ar, amazon.*, amazon.com.*: las formas en que una lista puede nombrarlo.
export function hostChain(host: string): string[] {
  const parts = host.toLowerCase().replace(/^www\./, '').split('.').filter(Boolean);
  if (parts.length < 2) return parts.length ? [parts[0]!] : [];
  const chain: string[] = [];
  for (let i = 0; i < parts.length - 1; i++) chain.push(parts.slice(i).join('.'));
  for (let i = 0; i < parts.length - 1; i++) for (let j = i + 1; j < parts.length; j++) chain.push(`${parts.slice(i, j).join('.')}.*`);
  return chain;
}

// Los selectores que valen en un sitio, según una lista: los propios del sitio y, salvo excepción, los generales
// que se piden por clave («*» = los que no empiezan con clase ni id).
export function selectorsFor(host: string, c: Cosmetic, keys: readonly string[]): string[] {
  const chain = hostChain(host);
  const has = (list: readonly string[]) => chain.some((d) => list.includes(d));
  if (has(c.eh)) return [];
  const out = new Set<string>();
  if (keys.includes('+')) for (const d of chain) for (const s of c.s[d] ?? []) out.add(s);
  if (!has(c.gh)) for (const k of keys) for (const s of c.g[k] ?? []) out.add(s);
  for (const s of exceptionsFor(host, c)) out.delete(s);
  return [...out];
}

// Lo que una lista pide no ocultar en ese sitio.
export const exceptionsFor = (host: string, c: Cosmetic): string[] => ['', ...hostChain(host)].flatMap((d) => c.x[d] ?? []);
