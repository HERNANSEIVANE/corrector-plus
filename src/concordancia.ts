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

// «Las payasadas que hicieron ya están hecha» → «hechas»: el participio o adjetivo que sigue a «estar» o a la voz
// pasiva concuerda con el verbo en número y con el sujeto en género.
const ESTAR_PL = 'est[aá]n|estaban|estuvieron|estar[aá]n|estar[ií]an|est[eé]n|estuvieran|estuviesen|estamos|est[aá]bamos|estuvimos|estaremos|quedaron|quedar[aá]n|quedaban';
const ESTAR_SG = 'est[aá]|estaba|estuvo|estar[aá]|estar[ií]a|est[eé]|estuviera|estuviese|qued[oó]';
const SER_PL = 'fueron|ser[aá]n|(?:han|hab[ií]an|hayan|hubieran|habr[aá]n) sido';
const SER_SG = 'fue|ser[aá]|(?:ha|hab[ií]a|haya|hubiera|habr[aá]) sido';
const ENTRE = '(?: (?:ya|muy|tan|bien|mal|todav[ií]a|a[uú]n|siempre|casi|bastante|totalmente|completamente|realmente|mejor|peor))?';
const PARTIC = 'hech|dich|escrit|abiert|cubiert|descubiert|rot|vuelt|devuelt|resuelt|envuelt|disuelt|puest|expuest|propuest|dispuest|impuest|compuest|muert|vist|previst|revist|impres|inscript|descript|frit';
const ADJ_ESTAR = 'list|llen|vací|content|enferm|limpi|suci|borrach|desnud|tranquil|quiet|flac|viv|loc|intact|complet|incomplet|correct|incorrect';
const COP_PL = `${ESTAR_PL}|${SER_PL}`;
const COP_SG = `${ESTAR_SG}|${SER_SG}`;
export const PREDICATE = `(?:${COP_PL}|${COP_SG})${ENTRE} (?<x>\\p{Ll}{2,}(?:ad|id|íd)[oa]s?|(?:${PARTIC}|${ADJ_ESTAR})[oa]s?)`;

// Terminan como un participio pero ahí son sustantivos, adverbios o un trato («¿cómo están querida?»).
const NOT_PART = new Set((
  'demasiado demasiada nada cada lado estado querido querida pasado debido dado cuidado sonido sentido vida comida bebida medida salida entrada llegada ' +
  'jornada temporada mirada década partida partido marido soldado abogado abogada diputado diputada senador resultado mercado grado ruido ' +
  'vestido pescado helado pecado pedido contenido significado líquido sólido rápido ácido válido cuñado cuñada criado empleado empleada delegado ' +
  'delegada jurado apartado tratado certificado dictado enviado candidato encargado encargada invitado invitada refugiado aliado aliada acusado portada mañana ' +
  'manada parada llamada posada fachada pomada ensalada granada almohada espada nómada seguida corrida movida subida caída bajada nevada herida'
).split(' '));
// «Fueron invitado…», «quedó empleado»: con «estar» estas sí son participios.
const PART_WITH_ESTAR = new Set('vestido pedido herida invitado invitada encargado encargada acusado jurado delegado delegada empleado empleada'.split(' '));
const ONLY_ESTAR = new RegExp(`^(?:${ADJ_ESTAR})[oa]s?$`, 'u');
const IS_ESTAR = new RegExp(`^(?:${ESTAR_PL}|${ESTAR_SG})$`, 'iu');
const VERB_END = new RegExp(`(?<!\\p{L})(${COP_PL}|${COP_SG})${ENTRE}\\s+$`, 'iu');
const IS_PL = new RegExp(`^(?:${COP_PL})$`, 'iu');

const SUBJ_DETS = 'el|la|los|las|un|una|unos|unas|este|esta|estos|estas|ese|esa|esos|esas|aquel|aquella|aquellos|aquellas|nuestro|nuestra|nuestros|nuestras|todos los|todas las';
const NOT_HEAD = '(?!(?:que|de|del|al|a|en|con|por|para|y|e|o|u|ni|se|no|me|te|le|les|nos|lo|la|los|las|mayoría|mayor|mitad|resto|una?|cual|cuales|vez|mañana|tarde|noche|día|semana|mes|año|fin|veces|días|meses|años|semanas)(?!\\p{L}))';
const ADV = '(?: (?:ya|no|todav[ií]a|a[uú]n|tambi[eé]n|siempre|nunca|hoy|ahora|ayer))*';
// El sujeto tiene que empezar la oración y ser simple: «las payasadas (jurídicas) (que hicieron) ya».
const SUBJECT = new RegExp(
  `(?:^|[.!?¿¡;:,\\n(«"“]|(?<!\\p{L})(?:porque|pero|si|cuando|aunque)(?= ))\\s*(${SUBJ_DETS}) ${NOT_HEAD}(\\p{L}+)( ${NOT_HEAD}\\p{L}+)?` +
  `( que(?: (?:me|te|le|les|nos|se|no|ya))* ${NOT_HEAD}\\p{L}+)?${ADV} ?$`, 'iu');
const A_TONICA = /^(?:agua|águila|alma|área|aula|hambre|hacha|ala|arca|acta|hada|alga|arma|ancla|áncora|alba|arpa|ama|haba|asa|ave|aspa|habla|aura|ánfora)$/i;

/** La forma correcta del participio después de «están», «fue», «han sido»…, o ninguna si concuerda o no hay seguridad. */
export function predicateAgreement(before: string, part: string): string[] {
  const m = VERB_END.exec(before);
  if (!m) return [];
  const verb = m[1]!;
  const estar = IS_ESTAR.test(verb);
  const plural = part.endsWith('s');
  const one = plural ? part.slice(0, -1) : part;
  if (NOT_PART.has(one) && !(estar && PART_WITH_ESTAR.has(one))) return [];
  if (!estar && ONLY_ESTAR.test(part)) return [];
  const verbPl = IS_PL.test(verb);
  const s = SUBJECT.exec(before.slice(0, m.index));
  let fem = one.endsWith('a');
  // «La policía cree que ayer fue asesinado»: «cree» no es un adjetivo, y el sujeto es otro.
  const otherClause = s?.[3] && (s[4] || verbPl) && !(verbPl && s[3].endsWith('s'));
  if (s && !otherClause && !A_TONICA.test(s[2]!)) {
    const det = s[1]!.toLowerCase();
    // «La mayoría están cansados»: si el sujeto no va con el verbo, del género no se sabe nada.
    if (det.endsWith('s') === verbPl) fem = /as?$/.test(det);
  }
  const right = `${one.slice(0, -1)}${fem ? 'a' : 'o'}${verbPl ? 's' : ''}`;
  if (right === part) return [];
  // «Están intentado sacarlo»: también puede faltar la ene de «intentando».
  return estar && verbPl && part.endsWith('ado') ? [right, part.replace(/ado$/, 'ando')] : [right];
}
