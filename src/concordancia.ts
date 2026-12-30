// «Los enfermedad» → «las enfermedades»: el artículo o demostrativo y el sustantivo que sigue no concuerdan.
// Solo con sustantivos de género seguro (por la terminación o de una lista corta) que no se confunden con un verbo.
type Known = (word: string) => boolean;
type Noun = { fem: boolean; plural: boolean; one: string; many: string };

// Cada fila: masculino singular, femenino singular, masculino plural, femenino plural.
const DETS = [
  ['el', 'la', 'los', 'las'], ['un', 'una', 'unos', 'unas'], ['este', 'esta', 'estos', 'estas'], ['ese', 'esa', 'esos', 'esas'],
  ['aquel', 'aquella', 'aquellos', 'aquellas'], ['nuestro', 'nuestra', 'nuestros', 'nuestras'],
  ['cuyo', 'cuya', 'cuyos', 'cuyas'], ['otro', 'otra', 'otros', 'otras'], ['mucho', 'mucha', 'muchos', 'muchas'],
  ['del', 'de la', 'de los', 'de las'], ['al', 'a la', 'a los', 'a las'],
];
const FEM = ['persona', 'empresa', 'semana', 'mujer', 'noche', 'deuda', 'gente', 'ley'];
const MASC = ['problema', 'sistema', 'idioma', 'día', 'mapa', 'planeta'];
const pluralOf = (w: string) => (/[aeiouáéíóú]$/.test(w) ? `${w}s` : `${w}es`);
const LISTED = new Map<string, Noun>();
for (const [list, fem] of [[FEM, true], [MASC, false]] as const) {
  for (const one of list) {
    const many = pluralOf(one);
    LISTED.set(one, { fem, plural: false, one, many });
    LISTED.set(many, { fem, plural: true, one, many });
  }
}

function nounOf(w: string): Noun | null {
  const listed = LISTED.get(w);
  if (listed) return listed;
  if (/[dt]ad$|tud$/.test(w)) return { fem: true, plural: false, one: w, many: `${w}es` };
  if (/(?:[dt]ad|tud)es$/.test(w)) return { fem: true, plural: true, one: w.slice(0, -2), many: w };
  if (/[csx]ión$/.test(w)) return /^(?:notición|lución)$/.test(w) ? null : { fem: true, plural: false, one: w, many: `${w.slice(0, -2)}ones` };
  if (/[csx]iones$/.test(w)) return /^(?:noticiones|luciones)$/.test(w) ? null : { fem: true, plural: true, one: `${w.slice(0, -4)}ón`, many: w };
  // «La desmiento» es un verbo.
  if (/(?:miento|\p{L}{2}ismo)s?$/u.test(w) && !/^(?:des)?miento$/.test(w)) {
    const plural = w.endsWith('s');
    return { fem: false, plural, one: plural ? w.slice(0, -1) : w, many: plural ? w : `${w}s` };
  }
  return null;
}

/** Las formas correctas de «artículo + sustantivo», o ninguna si ya concuerdan o no hay seguridad. */
export function agreement(span: string): string[] {
  const [det, word] = span.split(/\s+/) as [string, string];
  const noun = nounOf(word);
  const low = det.toLowerCase();
  const row = DETS.find((r) => r.includes(low));
  if (!noun || !row) return [];
  const at = row.indexOf(low);
  if (at % 2 === Number(noun.fem) && at >= 2 === noun.plural) return [];
  const form = (plural: boolean) => {
    const d = row[(plural ? 2 : 0) + Number(noun.fem)]!;
    return `${det === low ? d : d.charAt(0).toUpperCase() + d.slice(1)} ${plural ? noun.many : noun.one}`;
  };
  if (noun.one === 'gente') return [form(false)];
  // Si no coincide el número no se sabe cuál de los dos está mal: primero el plural.
  return at >= 2 === noun.plural ? [form(noun.plural)] : [form(true), form(false)];
}

const PREP = /(?<!\p{L})(?:de|en|con|por|sin|sobre|entre|desde|hasta|hacia|contra|según|ante|bajo|tras)\s+$/iu;
/** «Treinta y un días», «las mil y una noches»: ahí «un» es parte del número. */
export const isCompoundNumber = (before: string, span: string) => /^una?\s/i.test(span) && /(?<!\p{L})y\s+$/iu.test(before);
/** «No los menciones», «que la lesiones»: ahí es pronombre + verbo, salvo que antes haya una preposición. */
export function isCliticVerb(before: string, span: string, known?: Known): boolean {
  const [det, word] = span.split(/\s+/) as [string, string];
  if (!/^(?:la|los|las)$/i.test(det) || !word.endsWith('iones') || PREP.test(before)) return false;
  return !known || known(`${word.slice(0, -2)}ar`);
}

export const DET_WORDS = DETS.flat().filter((d) => !d.includes(' ')).map((d) => `[${d[0]}${d[0]!.toUpperCase()}]${d.slice(1)}`).join('|');

// Sustantivo + adjetivo pegado: «enfermedades inculpable», «problemas económica». Mismos sustantivos seguros,
// y adjetivos por su terminación, sin los que también son sustantivos («hospital», «médico», «directiva»).
const LISTED_WORDS = [...LISTED.keys()].filter((w) => !/^(?:gentes?|mujer(?:es)?)$/.test(w)).join('|');
export const NOUN_END = `${LISTED_WORDS}|\\p{Ll}*(?:[dt]ad(?:es)?|tud(?:es)?|[csx]i[oó]n(?:es)?|miento|mientos)`;
export const ADJ_END = '\\p{Ll}{2,}(?:[ao]s[ao]s?|iv[ao]s?|ic[ao]s?|ables?|ibles?|al(?:es)?)';
const NOT_ADJ = new Set((
  'capital hospital personal general animal final canal material arsenal total postal tribunal manual fiscal local cardenal portal ' +
  'médico político público periódico técnico mecánico gráfico tráfico plástico clásico crítico físico químico músico indico publico critico dedico ' +
  'médica política pública técnica mecánica gráfica plástica crítica física química música república fábrica práctica ética lógica estadística matemática informática ' +
  'directiva iniciativa alternativa ofensiva normativa narrativa perspectiva expectativa cooperativa defensiva archivo motivo objetivo operativo ' +
  'directivo ejecutivo dispositivo colectivo cultivo casa cosa causa pausa excusa esposa rosa mariposa prosa caso paso peso vaso abrazo ' +
  'cable sable responsable culpable variable tal cual igual concejal mal sal señal acaso'
).split(' '));

export function adjAgreement(before: string, adj: string): string[] {
  const noun = nounOf(/(\p{L}+)\s+$/u.exec(before)?.[1] ?? '');
  if (!noun) return [];
  const invariable = /(?:able|ible|al)(?:es|s)?$/.test(adj);
  const plural = adj.endsWith('s');
  const one = !plural ? adj : adj.endsWith('ales') ? adj.slice(0, -2) : adj.slice(0, -1);
  if (NOT_ADJ.has(one)) return [];
  if (plural === noun.plural && (invariable || one.endsWith('a') === noun.fem)) return [];
  const base = invariable ? one : `${one.slice(0, -1)}${noun.fem ? 'a' : 'o'}`;
  return [noun.plural ? pluralOf(base) : base];
}

// Antes del sustantivo tiene que haber un artículo o empezar la oración, y ese grupo no puede venir de otro
// sustantivo: en «los medios de comunicación occidentales» o «la capacidad y la dignidad reales» el plural está bien.
const DET_BEFORE = new RegExp(`(?:^|[.!?¿¡:;\\n(«"]|(?<!\\p{L})(\\p{L}+))\\s*(?<!\\p{L})(?:${DET_WORDS})\\s+\\p{L}+\\s+$`, 'u');
const NOUN_FIRST = /(?:^|[.!?¿¡\n]\s*)\p{L}+\s+$/u;
const LINKS = /^(?:y|e|o|u|ni|de|del|al)$/i;
export function isLooseAdjective(before: string, adj: string, after: string, known?: Known): boolean {
  if (/^\s*[-/–—]/.test(after)) return true;
  if (known) {
    // «Radica», «implica», «acosa»: es el verbo de la oración, no un adjetivo.
    const stem = adj.replace(/s$/, '').slice(0, -1);
    if (!known(adj) || known(`${stem}ar`)) return true;
  }
  const m = DET_BEFORE.exec(before);
  if (!m) return !NOUN_FIRST.test(before);
  if (adj.endsWith('s') && /(?<!\p{L})(?:y|e|o|u|ni)\s/iu.test(before)) return true;
  return !!m[1] && LINKS.test(m[1]) || /(?<!\p{L})(?:del|al)\s+\p{L}+\s+$/iu.test(before);
}
