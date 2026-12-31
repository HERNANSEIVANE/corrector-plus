// Reglas de gramática, puntuación y estilo al estilo LanguageTool: cada hallazgo trae
// la regla que lo marcó, una explicación corta y las correcciones posibles.
// Son patrones conservadores: mejor callar que marcar algo que está bien.
import type { Range } from './check';
import type { Base } from './idioma';
import { adjAgreement, ADJ_END, agreement, DET_WORDS, isCliticVerb, isCompoundNumber, isLooseAdjective, NOUN_END, PREDICATE, predicateAgreement } from './concordancia';
import { mask } from './punct';
import { NOMBRE_CON_TILDE, TILDE_SIEMPRE, TILDE_TRAS_ARTICULO } from './tildes';

export type RuleKind = 'grammar' | 'style';
export type RuleRange = Range & { kind: RuleKind; rule: string; message: string; suggestions: string[] };

type Fix = (span: string, before: string) => string[];
type Rule = { id: string; kind: RuleKind; re: RegExp; message: string; fix: Fix; keep?: (text: string, start: number, span: string, known?: Known) => boolean };
type Known = (word: string) => boolean;

// \b de JS no entiende tildes ni eñes: se reemplaza por límites de letra Unicode.
const L = '[\\p{L}\\p{M}\\p{N}_]';
const B = `(?:(?<!${L})(?=${L})|(?<=${L})(?!${L}))`;
const re = (src: string, flags = 'i') => new RegExp(src.replace(/\\b/g, B), `gdu${flags}`);
const to = (...out: string[]): Fix => () => out;
/** Como to, pero con mayúscula si lo marcado la tiene. */
const toCase = (out: string): Fix => (s) => [/^\p{Lu}/u.test(s) ? out.charAt(0).toUpperCase() + out.slice(1) : out];
const lowerMap = (map: Record<string, string>): Fix => (s) => {
  const hit = map[s.toLowerCase()];
  return hit ? [hit] : [];
};
/** Como lowerMap, pero conserva la mayúscula inicial («Dolar» → «Dólar»). */
const sameCase = (map: Record<string, string>): Fix => (s) => {
  const hit = map[s.toLowerCase()];
  return hit ? [/^\p{Lu}/u.test(s) ? hit.charAt(0).toUpperCase() + hit.slice(1) : hit] : [];
};
// Fin de cláusula: un signo o el final del texto.
const END = '(?=\\s*(?:[.,;:!?)\\]…]|$)|[»”"])';

const ACCENT: Record<string, string> = {
  que: 'qué', como: 'cómo', donde: 'dónde', cuando: 'cuándo', quien: 'quién', quienes: 'quiénes', cual: 'cuál', cuales: 'cuáles',
  cuanto: 'cuánto', cuanta: 'cuánta', cuantos: 'cuántos', cuantas: 'cuántas', adonde: 'adónde', porque: 'por qué', 'por que': 'por qué',
};
// Después de «no sé que + infinitivo»: si sigue un verbo conjugado, «que» no pregunta («no sé que hablar sea fácil»).
const NO_SUBORDINADA = '(?!\\s+(?:es|sea|son|sean|era|fue|esté|está|tenga|tiene|pueda|puede|sirva|sirve|resulte|resulta|alcance|alcanza|haga|hace)\\b)';
// Palabras terminadas en -ar, -er, -ir que no son infinitivos: no se conjugan.
const NO_VERBO = new Set(['lugar', 'mujer', 'ayer', 'hogar', 'bar', 'mar', 'par', 'azar', 'dólar', 'taller', 'placer', 'carácter', 'líder', 'cualquier',
  'primer', 'tercer', 'militar', 'particular', 'popular', 'familiar', 'similar', 'regular', 'celular', 'titular', 'auxiliar', 'alquiler', 'mártir',
  'pilar', 'collar', 'altar', 'manjar', 'azúcar', 'ejemplar', 'escolar', 'nuclear', 'solar', 'lunar', 'singular', 'peculiar', 'vulgar', 'póster',
  'chofer', 'cáncer', 'súper', 'máster', 'váter', 'bazar', 'radar', 'néctar', 'cadáver', 'revólver', 'souvenir', 'porvenir', 'elixir', 'nadir', 'emir']);
const VOSEO_IRREGULAR: Record<string, string> = { ser: 'sos', ir: 'vas', ver: 'ves', dar: 'das', haber: 'has' };
const VOSEO_FIN: Record<string, string> = { ar: 'ás', er: 'és', ir: 'ís' };
/** «hablar» → «hablás»; nada si la palabra no es un infinitivo. */
const voseoDe = (word: string) => {
  const w = word.toLowerCase();
  if (NO_VERBO.has(w)) return undefined;
  return VOSEO_IRREGULAR[w] ?? (w.length > 3 ? w.slice(0, -2) + VOSEO_FIN[w.slice(-2)] : undefined);
};
/** «que hablar» → «qué hablar», respetando la mayúscula. */
const queTilde = (s: string) => s.replace(/^(q)ue/i, '$1ué').replace(/^(Q)UÉ/, '$1UÉ');
const PART = 'sido|habido|tenido|estado|hecho|dicho|visto|ido|comido|leído|escrito|pensado|querido|podido|tratado|llegado|venido|pasado|dado|puesto|vuelto|abierto|roto|terminado|trabajado|hablado|encontrado|perdido|ganado|salido|vivido|conocido|recibido|mandado|enviado|olvidado|pedido';
const QUANT = 'muchos|muchas|varios|varias|algunos|algunas|pocos|pocas|unos|unas|demasiados|demasiadas|tantos|tantas|bastantes|más|menos|\\p{N}+';
// Femeninos con «a» tónica (Manual de Gramática del Español, UdelaR). Sin «arma», «habla», «ancla» y «ama» sueltas:
// también son verbos («la arma», «la habla»).
const A_TONICA = 'agua|águila|alma|área|aula|hambre|hacha|ala|arca|acta|hada|alga|ánfora|aspa|áncora|alba|ánima|arpa|arma de fuego|arma blanca|ama de casa|haba|asa';
const ADJ_AGUA = 'frío|sucio|limpio|claro|contaminado|estancado|tibio|salado|negro|blanco|rojo|verdoso|público|privado|técnico|administrativo|económico|geográfico|metropolitano|urbano|protegido|afectado|jurídico|educativo|académico|temático|gemelo|lleno|vacío|roto|cerrado|abierto|firmado|dañado|quebrado|magno|costero|turístico';
// Sustantivos en plural que siguen a «haber» cuando significa «existir» (no «habían dicho»).
const PLURAL_COSA = 'cosas|problemas|personas|chicos|chicas|niños|niñas|hombres|mujeres|casos|cambios|errores|demoras|dudas|consultas|reuniones|clases|elecciones|manifestaciones|protestas|heridos|muertos|víctimas|testigos|novedades|quejas|reclamos|facturas|clientes|lugares|días|momentos|veces|gritos|golpes|tiros|incidentes|accidentes|inconvenientes|dificultades|diferencias|discusiones|peleas|paros|cortes|lluvias|tormentas|inundaciones|autos|libros|mesas|sillas|entradas|opciones|posibilidades|razones|motivos|pruebas|documentos|empresas|productos|precios|descuentos|aumentos|despidos|negociaciones|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|cien|miles|cientos|otros|otras|muchísimos|muchísimas|ciertos|ciertas|diferentes|distintos|distintas|nuevos|nuevas|grandes|serios|serias|graves';
// Verbos que casi siempre llevan «a alguien»: decirle, avisarle, pedirle…
const VERBO_LE = 'dije|dijiste|dijo|dijimos|dijeron|digo|decís|dice|decimos|dicen|decía|avisé|avisaste|avisó|avisamos|avisaron|aviso|avisá|pedí|pediste|pidió|pedimos|pidieron|pido|pide|piden|di|diste|dio|dimos|dieron|doy|da|damos|dan|mandé|mandaste|mandó|mandamos|mandaron|mando|pregunté|preguntaste|preguntó|preguntaron|pregunto|conté|contaste|contó|contaron|cuento|expliqué|explicaste|explicó|explicaron|explico|explica|contesté|contestó|contestaron|respondí|respondió|respondieron|escribí|escribió|escribieron|regalé|regaló|compré|compró|enseñé|enseñó|prometí|prometió|prometieron|robó|robaron|cobró|cobran|cobraron|cobra|pagó|pagaron|paga|pagan|pagué|agradezco|agradeció|agradecemos|gusta|gustó|interesa|importa|conviene|molesta|preocupa|duele|falta|recuerdo|recordó|exigió|exigen|exige|ofreció|ofrecieron|ofrece|ofrecen';
const REPEAT_OK = new Set(['had', 'that', 'ha', 'very', 'so', 'bye', 'não', 'sim', 'muito', 'né', 'kk', 'rs', 'tchau', 'no', 'sí', 'si', 'ya', 'ja', 'je', 'ji', 'jo', 'dale', 'chau', 'muy', 'tan', 'bla', 'pum', 'toc', 'tic', 'ta', 'mmm', 'pero', 'nada', 'bueno', 'vamos', 'cada', 'poco']);
const ABBR = new Set(['etc', 'ej', 'pág', 'págs', 'pag', 'nro', 'núm', 'num', 'aprox', 'tel', 'av', 'dr', 'dra', 'sr', 'sra', 'srta', 'ud', 'uds', 'vs', 'art', 'arts', 'inc', 'cap', 'lic', 'ing', 'prof', 'cía', 'cia', 'depto', 'dto', 'gral', 'p', 'pp', 'vol', 'fig', 'aa', 'ee', 'uu', 'e', 'i', 'a', 'm', 'p.ej', 'e.g', 'i.e', 'mr', 'mrs', 'ms', 'jr', 'st', 'no', 'approx', 'vs']);

// Sustantivos y adjetivos esdrújulos que sin tilde coinciden con un verbo (medica, numero, practica).
const ESDR: Record<string, string> = Object.fromEntries(
  ['médico', 'médica', 'médicos', 'médicas', 'práctica', 'práctico', 'prácticas', 'prácticos', 'pública', 'público', 'públicas',
    'públicos', 'crítica', 'crítico', 'críticas', 'críticos', 'fábrica', 'fábricas', 'réplica', 'rúbrica', 'música', 'química',
    'químico', 'última', 'último', 'últimas', 'últimos', 'ánimo', 'página', 'páginas', 'límite', 'límites', 'término', 'términos',
    'título', 'títulos', 'número', 'números', 'depósito', 'depósitos', 'cálculo', 'cálculos', 'círculo', 'vínculo', 'vínculos',
    'válido', 'válida', 'líquido', 'estímulo', 'estímulos', 'íntimo', 'íntima', 'tránsito', 'crédito', 'créditos', 'mérito',
    'méritos', 'artículo', 'artículos', 'catálogo', 'diálogo', 'específico', 'específica', 'genérico', 'genérica', 'cómputo',
    'pronóstico', 'diagnóstico', 'súplica', 'lástima', 'cómplice', 'cómplices', ...TILDE_TRAS_ARTICULO]
    .map((w) => [w.normalize('NFD').replace(/́/g, '').normalize('NFC'), w]),
);
// Artículo y sustantivo tienen que concordar: «los numero» o «la practica» son pronombre + verbo.
const ESDR_W = (re: RegExp) => Object.keys(ESDR).filter((w) => re.test(w)).join('|');
const DET_TILDE = [
  ['el|un|del|al|este|ese|aquel|su|mi|tu|nuestro|otro|cada|primer|nuevo|buen|gran|mismo', ESDR_W(/[oe]$/)],
  ['los|unos|estos|esos|sus|mis|tus|nuestros|otros|nuevos|mismos', ESDR_W(/[oe]s$/)],
  ['una|esta|esa|aquella|su|mi|tu|nuestra|otra|cada|primera|nueva|buena|gran|misma|toda', ESDR_W(/[ae]$/)],
  ['las|unas|estas|esas|sus|mis|tus|nuestras|otras|nuevas|mismas', ESDR_W(/[ae]s$/)],
  ['la', 'pagina|paginas|musica|ultima|medica|valida|intima|quimica|lastima'],
].map(([det, w]) => `(?<=\\b(?:${det}) )(?=(?:${w})\\b)`).join('|');
const COP = 'es|son|era|eran|fue|fueron|soy|sos|somos|sea|sean|muy|tan|más|bien';

// Lugares que en minúscula también son una palabra común («argentina» es adjetivo, «salta» es verbo,
// «rosario» es sustantivo): solo se marcan después de una preposición de lugar, donde son el nombre propio.
// Los que nunca son palabra común («españa», «brasil») ya los marca la ortografía.
// FUERTES: después de cualquier preposición de lugar; DEBILES: solo después de en/desde/hasta/hacia.
const LUGARES_FUERTES = [
  'república argentina', 'buenos aires', 'gran buenos aires', 'capital federal', 'santa fe', 'mar del plata', 'entre ríos',
  'río negro', 'san luis', 'san juan', 'santa cruz', 'tierra del fuego', 'la rioja', 'santiago del estero', 'lomas de zamora',
  'la matanza', 'san isidro', 'vicente lópez', 'tres de febrero', 'estados unidos', 'nueva york', 'reino unido', 'costa rica',
  'puerto rico', 'nueva zelanda', 'argentina', 'chile', 'cuba', 'china', 'japón', 'córdoba', 'salta', 'chaco', 'santiago',
  'parís', 'roma', 'morón', 'avellaneda', 'recoleta',
];
const LUGARES_DEBILES = ['la plata', 'rosario', 'misiones', 'corrientes', 'ecuador', 'merlo', 'tigre', 'pilar', 'escobar', 'olivos', 'caballito'];
// «En», «De»…: la preposición puede venir con mayúscula al empezar la oración.
const anyCase = (w: string) => `[${w[0]}${w[0]!.toUpperCase()}]${w.slice(1)}`;
const lugar = (preps: string[], places: string[]) =>
  `(?<=(?<!${L})(?:${preps.map(anyCase).join('|')})\\s+)(?<x>${[...places].sort((a, b) => b.length - a.length).join('|')})(?!${L})`;
const LUGAR_RE = `(?:${lugar(['en', 'desde', 'hasta', 'hacia', 'de', 'a', 'para', 'por'], LUGARES_FUERTES)}|${lugar(['en', 'desde', 'hasta', 'hacia'], LUGARES_DEBILES)})`;
// Mayúscula en cada palabra, salvo los conectores del medio («Mar del Plata», «Lomas de Zamora»).
const properName = (s: string) => s.split(' ').map((w, i) => (i > 0 && ['de', 'del', 'la', 'y'].includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const PLACE_AFTER = new RegExp(`(?<!${L})(?:en|desde|hasta|hacia)\\s+$`, 'iu');
const PLACE_AFTER_STRONG = new RegExp(`(?<!${L})(?:de|a|para|por)\\s+$`, 'iu');
const STRONG = new Set(LUGARES_FUERTES);
const PLACES = new Set([...LUGARES_FUERTES, ...LUGARES_DEBILES]);
export type PlaceSlot = 'todos' | 'fuertes';
/** Qué lugares pueden venir después de este texto: «en» admite todos; «de», «a»… solo los que no se confunden. */
export const placeSlot = (before: string): PlaceSlot | undefined =>
  PLACE_AFTER.test(before) ? 'todos' : PLACE_AFTER_STRONG.test(before) ? 'fuertes' : undefined;
/** La sugerencia que es un lugar va con mayúscula si el hueco lo admite («en argnetina» → «Argentina»). */
export const placeName = (s: string, slot: PlaceSlot) => ((slot === 'todos' ? PLACES : STRONG).has(s) ? properName(s) : s);

// Las que valen para cualquier idioma; el resto son solo del español.
const UNIVERSAL = new Set(['PALABRA_REPETIDA', 'ESPACIOS_DOBLES', 'ESPACIO_ANTES_DE_SIGNO', 'FALTA_ESPACIO_COMA', 'FALTA_ESPACIO_PUNTO', 'COMA_DOBLE', 'DOS_PUNTOS', 'MAYUSCULA_INICIO']);

// «Bs.As.» y «Bs. As.» están bien (y «BS.AS.» en un texto todo en mayúsculas).
const BSAS_BIEN = /^(?:Bs\. ?As\.|BS\. ?AS\.)$/;
const TRAS_BSAS = /(?<![\p{L}\p{N}])bs\.? ?as\.$/iu;

const RULES: Rule[] = [
  // Van antes que la mayúscula de inicio: en «los enfermedad», lo primero es la concordancia.
  {
    id: 'CONCORDANCIA', kind: 'grammar', message: 'El artículo y el sustantivo no concuerdan en género o número.',
    re: re(`(?<![\\p{L}\\p{M}\\p{N}_])(?<x>(?:${DET_WORDS}) \\p{Ll}{3,})(?![\\p{L}\\p{M}\\p{N}_-])`, ''),
    fix: agreement,
    keep: (t, start, span, known) => {
      const before = t.slice(Math.max(0, start - 12), start);
      // «Unos ven problemas y otros oportunidades»: ahí «otros» no acompaña al sustantivo.
      if (/^otr[oa]s? /i.test(span) && /(?<!\p{L})(?:algun|un)[oa]s?(?!\p{L})/iu.test(t.slice(Math.max(0, start - 80), start))) return false;
      return !isCliticVerb(before, span, known) && !isCompoundNumber(before, span);
    },
  },
  {
    id: 'CONCORDANCIA_ADJETIVO', kind: 'grammar', message: 'El sustantivo y el adjetivo no concuerdan en género o número.',
    re: re(`(?<![\\p{L}\\p{M}\\p{N}_-])(?:${NOUN_END}) (?<x>${ADJ_END})(?![\\p{L}\\p{M}\\p{N}_-])`, ''),
    fix: (s, before) => adjAgreement(before, s),
    keep: (t, start, span, known) => !isLooseAdjective(t.slice(Math.max(0, start - 60), start), span, t.slice(start + span.length, start + span.length + 3), known),
  },
  {
    id: 'CONCORDANCIA_PREDICADO', kind: 'grammar', message: 'No concuerda en género o número con aquello de lo que se habla («las tareas ya están hechas»).',
    re: re(`(?<![\\p{L}\\p{M}\\p{N}_-])${PREDICATE}(?![\\p{L}\\p{M}\\p{N}_-])`),
    fix: (s, before) => predicateAgreement(before, s),
  },
  {
    id: 'BUENOS_AIRES', kind: 'grammar', message: 'La abreviatura de Buenos Aires va con mayúsculas y con puntos.',
    re: re('(?<![\\p{L}\\p{M}\\p{N}_])(?<x>bs\\.?[ \\t\\u00a0]{0,2}as\\.?)(?!\\.?[\\p{L}\\p{M}\\p{N}_])'),
    fix: (s) => (/^BS[^a-z]*AS/.test(s) ? ['BS.AS.', 'BS. AS.', 'BUENOS AIRES'] : ['Bs.As.', 'Bs. As.', 'Buenos Aires']),
    keep: (_t, _s, span) => !BSAS_BIEN.test(span) && span !== 'BSAS',
  },
  // --- Puntuación y espacios ---
  {
    id: 'PALABRA_REPETIDA', kind: 'grammar', message: 'Palabra repetida: probablemente sobra una.',
    re: re('\\b(?<x>(\\p{L}+)\\s+\\2)\\b'),
    fix: (s) => [s.split(/\s+/)[0]!],
    keep: (_t, _s, span) => {
      const [a, b] = span.split(/\s+/) as [string, string];
      // «Taca Taca», «el El Niño», «de De Céspedes»: nombres propios.
      return !REPEAT_OK.has(a.toLowerCase()) && !/^\p{Lu}/u.test(b);
    },
  },
  {
    id: 'ESPACIOS_DOBLES', kind: 'style', message: 'Hay más de un espacio seguido.',
    re: re('(?<=[^\\s])(?<x> {2,})(?=[^\\s])'), fix: to(' '),
  },
  {
    id: 'ESPACIO_ANTES_DE_SIGNO', kind: 'grammar', message: 'Antes de un signo de puntuación no va espacio.',
    re: re('(?<=[\\p{L}\\p{N}])(?<x> +(?:[,!?)\\]]|\\.(?![.\\p{N}])|[:;](?=\\s|$)))'), fix: (s) => [s.trim()],
  },
  {
    id: 'FALTA_ESPACIO_COMA', kind: 'grammar', message: 'Después de la coma o el punto y coma va un espacio.',
    re: re('(?<=\\p{L})(?<x>[,;])(?=\\p{L})'), fix: (s) => [`${s} `],
  },
  {
    id: 'FALTA_ESPACIO_PUNTO', kind: 'grammar', message: 'Después del punto va un espacio.',
    re: re('(?<=\\p{Ll}{2})(?<x>\\.)(?=\\p{Lu}\\p{Ll})', ''), fix: to('. '),
  },
  {
    id: 'COMA_DOBLE', kind: 'grammar', message: 'Hay dos comas seguidas.',
    re: re('(?<x>,\\s*,+)'), fix: to(','),
  },
  {
    id: 'DOS_PUNTOS', kind: 'grammar', message: 'Dos puntos seguidos: o es un punto o son puntos suspensivos (tres).',
    re: re('(?<![.])(?<x>\\.\\.)(?![.])'), fix: to('.', '...'),
  },
  {
    // Al principio del texto, de un párrafo (después de un salto de línea) o después de . ! ?
    // Solo palabras todas en minúscula (no «iPhone») y que no sean el comienzo de un link o un email.
    id: 'MAYUSCULA_INICIO', kind: 'grammar', message: 'La oración o el párrafo empieza con mayúscula.',
    re: re('(?<=^[ \\t]{0,20}|\\n[ \\t]{0,20}|(?:^|[^.])[.!?]\\s{1,20})(?<x>\\p{Ll}+)(?![\\p{L}\\p{N}_]|[.@/:][^\\s])', ''),
    fix: (s) => [s.charAt(0).toUpperCase() + s.slice(1)],
    keep: (t, start) => {
      const before = t.slice(0, start).replace(/\s+$/, '');
      // «EE.UU. revisará», «Petrona V. de Cordero», «Washington D. C. tienen», «S.A. y»: es una sigla o una inicial.
      if (/(?<![\p{L}])(?:\p{Lu}{1,2}\.)$/u.test(before)) return false;
      if (TRAS_BSAS.test(before)) return false;
      const last = /([\p{L}.]+)\.$/u.exec(before)?.[1]?.toLowerCase();
      return !last || !ABBR.has(last.replace(/\.$/, ''));
    },
  },

  // «ciento de tweets» → «cientos de tweets». «El diez por ciento de los votos» y «un ciento de huevos» están bien.
  {
    id: 'CIENTOS_DE', kind: 'grammar', message: 'Para una cantidad indefinida es «cientos de».',
    re: re('(?<!\\b(?:por|el|un|medio)\\s+)\\b(?<x>ciento)\\s+de\\b'),
    fix: (s) => [`${s}s`],
  },

  {
    id: 'MAYUSCULA_LUGAR', kind: 'grammar', message: 'Los nombres de países, provincias y ciudades van con mayúscula.',
    re: re(LUGAR_RE, ''),
    fix: (s) => [properName(s)],
    // «argentina.gob.ar» es un sitio; «en misiones espaciales», «en misiones de paz» es el sustantivo.
    keep: (t, start, span) => {
      const after = t.slice(start + span.length);
      return !/^\.\p{L}/u.test(after) && !(span === 'misiones' && /^\s+(?:de|\p{L}+[ae]s)(?!\p{L})/u.test(after));
    },
  },

  // --- Tildes diacríticas ---
  {
    id: 'INTERROGATIVO_SIN_TILDE', kind: 'grammar', message: 'En preguntas y exclamaciones, los interrogativos llevan tilde.',
    re: re('(?<=¿\\s*(?:(?:a|de|en|con|para|por|desde|hasta|hacia|sin|sobre)\\s+)?)(?<x>por que|porque|que|como|donde|cuando|quien|quienes|cual|cuales|cuanto|cuanta|cuantos|cuantas|adonde)\\b'),
    fix: lowerMap(ACCENT),
  },
  {
    id: 'EXCLAMATIVO_SIN_TILDE', kind: 'grammar', message: 'En exclamaciones, «qué», «cómo» y «cuánto» llevan tilde.',
    re: re('(?<=¡\\s*)(?<x>que|como|cuanto|cuanta|cuantos|cuantas)\\b'), fix: lowerMap(ACCENT),
  },
  {
    id: 'POR_QUE_INDIRECTO', kind: 'grammar', message: 'En preguntas indirectas se escribe «por qué» (separado y con tilde).',
    re: re('\\b(?:sé|saber|sabés|sabes|sabe|sabemos|entiendo|entendés|pregunto|preguntó|explicame|explícame|decime|dime|contame|cuéntame|averiguar|ver) (?<x>porque|por que)\\b'),
    fix: to('por qué'),
  },
  // «No sé que hacer» → «qué hacer». «No sé que hablar sea fácil» no es pregunta: se deja.
  {
    id: 'QUE_INDIRECTO', kind: 'grammar', message: 'En preguntas indirectas, «qué» lleva tilde.',
    re: re(`\\bno (?:sé|se|sabés|sabes|sabe|sabemos|saben|sabía|sabíamos|supe|supo) (?<x>que \\p{L}+(?:ar|er|ir))\\b${NO_SUBORDINADA}`),
    fix: (s) => [queTilde(s)],
  },
  // «No entiendo que hablar» → «qué hablás» (se le habla a alguien) o «qué hablar».
  {
    id: 'QUE_INDIRECTO_VERBO', kind: 'grammar',
    message: 'En preguntas indirectas, «qué» lleva tilde. Si le hablás a alguien, el verbo va conjugado («qué hablás»).',
    re: re(`\\bno (?:entiendo|entendí|entiende|entendemos|entienden|entendía) (?<x>que \\p{L}+(?:ar|er|ir))\\b${NO_SUBORDINADA}`),
    fix: (s) => {
      const vos = voseoDe(s.split(/\s+/)[1]!);
      return vos ? [queTilde(`${s.split(/\s+/)[0]} ${vos}`), queTilde(s)] : [queTilde(s)];
    },
  },
  // «Hay gente al lado de ella, qué es amigo de esos» → «que es». Si hay una pregunta o un verbo de saber o decir, no se toca.
  {
    id: 'QUE_RELATIVO', kind: 'grammar', message: 'Acá «que» no pregunta: se refiere a lo anterior y va sin tilde.',
    re: re('\\b(?:gente|personas?|tipos?|alguien|ella|él|ellos|ellas|amig[oa]s?|abogad[oa]s?|clientes?|empresas?|cosas?),? (?<x>qué) (?:es|son|era|eran|fue|fueron|está|están|estaba|estaban|tiene|tienen|hace|hacen|dice|dicen|quiere|quieren|puede|pueden)\\b', ''),
    fix: to('que'),
    keep: (t, start) => {
      const before = t.slice(0, start).split(/[.\n]/).pop()!;
      const after = t.slice(start).split(/[.\n]/)[0]!;
      return !/[¿?¡!]/.test(before + after) && !/(?:sab|sé|sep|supo|supe|pregunt|dec|dij|dig|dice|explic|entend|entiend|mir|ver|ves|viste|averigu|import|idea|cont|cuent|duda|pens|piens|discut|defin)/iu.test(before);
    },
  },
  // «Dijo que Lilia que era…»: el segundo «que» sobra.
  {
    id: 'QUE_DE_MAS', kind: 'grammar', message: 'El segundo «que» sobra.',
    re: re('\\b(?:dij|dic|dec|dig|cont|cuent|asegur|afirm|sostuv|sostien|cre|pens|piens)\\p{L}*(?: \\p{L}+){0,3} que (?:\\p{Lu}\\p{L}+ ){1,2}(?<x>que (?:es|son|era|eran|fue|fueron|está|están|estaba|estaban|tiene|tienen|tenía|tenían))\\b', ''),
    fix: (s) => [s.split(/\s+/)[1]!],
  },
  // «Es con amigo de esos»: en singular y sin artículo, es «como».
  {
    id: 'ES_CON', kind: 'grammar', message: 'Probablemente quisiste decir «como».',
    re: re('\\b(?:es|era|fue|sos|soy) (?<x>con) +(?:amig[oa]|herman[oa]|hij[oa]|padre|madre|soci[oa]|enemig[oa]|compañer[oa]) +(?:de|del|mío|mía|tuyo|tuya|suyo|suya)\\b'),
    fix: to('como'),
  },
  {
    id: 'EL_PORQUE', kind: 'grammar', message: 'Como sustantivo («el motivo») se escribe «porqué», junto y con tilde.',
    re: re('\\b(?:el|un|su|sus|los) (?<x>porque|por qué|por que)\\b'), fix: to('porqué'),
  },
  {
    id: 'POR_QUE_SEPARADO', kind: 'grammar', message: '¿Causa o pregunta? «Porque» explica la causa; «por qué» pregunta.',
    re: re('\\b(?<x>por que)\\b'), fix: to('porque', 'por qué'),
    // «Se inclina por que», «abogó por que», «trabajan por que»: ahí es «por» + «que».
    keep: (t, start) => !/(?:inclin|abog|vel|luch|trabaj|preocup|interes|apost|apuest|breg|pugn|opt|esforz|esfuerz|pel|pid|ped|rez|mor|muer)\p{L}*\s+$/iu.test(t.slice(Math.max(0, start - 25), start)),
  },
  {
    id: 'MI_PRONOMBRE', kind: 'grammar', message: 'Como pronombre (después de preposición), «mí» lleva tilde.',
    re: re(`\\b(?:a|para|de|por|sin|contra|ante|hacia|según|sobre|entre|en) (?<x>mi)${END}`), fix: to('mí'),
  },
  {
    id: 'TU_PRONOMBRE', kind: 'grammar', message: 'Como pronombre personal, «tú» lleva tilde.',
    re: re(`\\b(?:y|que|como|o) (?<x>tu)${END}`), fix: to('tú'),
  },
  {
    id: 'EL_PRONOMBRE', kind: 'grammar', message: 'Como pronombre personal, «él» lleva tilde.',
    re: re(`\\b(?:a|para|de|por|con|sin|según|que|contra|entre|hacia|ante|sobre|como|y) (?<x>el)${END}`, ''), fix: to('él'),
  },
  {
    id: 'SE_SABER', kind: 'grammar', message: 'Del verbo saber, «sé» lleva tilde.',
    re: re('\\b(?:no|yo|ya) (?<x>se)(?=\\s+(?:si|nada|bien|cómo|dónde|cuándo|qué|quién|cuál|por qué|mucho|todavía|aún)\\b|\\s*[.,!?]|\\s*$)'),
    fix: to('sé'),
  },
  {
    id: 'SI_AFIRMACION', kind: 'grammar', message: 'Como afirmación, «sí» lleva tilde.',
    re: re('\\b(?:que|eso|ahora|bueno|pues|esta vez|claro) (?<x>si)(?=\\s*(?:[.!»”"]|$))'), fix: to('sí'),
  },
  // --- Contracciones ---
  {
    id: 'DE_EL', kind: 'grammar', message: '«De» + «el» se contrae en «del».',
    re: re('\\b(?<x>de el)\\b(?=\\s+\\p{Ll})(?!\\s+(?:le|les|lo|la|los|me|te|se|nos|no|también|tampoco|mismo|misma|sí|y|o|pero|quien)\\b)', ''),
    fix: to('del'),
  },
  {
    id: 'A_EL', kind: 'grammar', message: '«A» + «el» se contrae en «al».',
    re: re('\\b(?<x>a el)\\b(?=\\s+\\p{Ll})(?!\\s+(?:le|les|lo|la|los|me|te|se|nos|no|también|tampoco|mismo|misma|sí|y|o|pero|que|quien)\\b)', ''),
    fix: to('al'),
  },

  // --- Verbo haber y confusiones frecuentes ---
  { id: 'HABER_SI', kind: 'grammar', message: '«A ver» (del verbo ver) va separado; «haber» es el verbo auxiliar.', re: re('\\b(?<x>haber) si\\b'), fix: to('a ver') },
  {
    id: 'VOY_HABER', kind: 'grammar', message: 'Falta la «a»: «va a haber» (existir) o «voy a ver» (mirar).',
    re: re('\\b(?:voy|vas|vamos|va|van|vengo|venimos) (?<x>haber)\\b'), fix: to('a ver', 'a haber'),
  },
  {
    id: 'DEBE_A_VER', kind: 'grammar', message: 'Después de «puede», «debe» y similares va el verbo «haber».',
    re: re('\\b(?:debe|deben|debería|deberían|debió|debieron|puede|pueden|podría|podrían|pudo|suele|parece|parecía|podés|puedes|debés|debes) (?<x>a ver)\\b(?!\\s+(?:si|qué|que|cómo|como|cuándo|dónde)\\b)'),
    fix: to('haber'),
  },
  { id: 'E_ECHO', kind: 'grammar', message: '«He hecho»: «he» (verbo haber) y «hecho» (de hacer) llevan hache.', re: re('\\b(?<x>e echo|e hecho|he echo)\\b'), fix: to('he hecho') },
  { id: 'A_SIDO', kind: 'grammar', message: '«Ha» (verbo haber) lleva hache.', re: re('\\b(?<x>a) (?:sido|habido)\\b'), fix: to('ha') },
  { id: 'E_PARTICIPIO', kind: 'grammar', message: '«He» (verbo haber) lleva hache.', re: re(`\\b(?<x>e) (?:${PART})\\b`), fix: to('he') },
  { id: 'HAZ_PARTICIPIO', kind: 'grammar', message: '«Has» (verbo haber) se escribe con ese.', re: re(`\\b(?<x>haz|as) (?:${PART})\\b`), fix: to('has') },
  {
    id: 'HA_INFINITIVO', kind: 'grammar', message: 'Antes de un infinitivo va la preposición «a», sin hache.',
    re: re('\\b(?:voy|vas|va|vamos|van|ir|iba|íbamos|iban|fui|fue|fuimos|fueron|vengo|viene|vienen|empiezo|empieza|empezó|empecé|volví|vuelvo|vuelve|volvió|aprendí|aprendo|enseñé|ayudo) (?<x>ha) \\p{L}+(?:ar|er|ir)\\b'),
    fix: to('a'),
  },
  {
    id: 'ECHO_HECHO', kind: 'grammar', message: '«Hecho» (de hacer) lleva hache; «echo» es de echar.',
    re: re('\\b(?:he|has|ha|hemos|han|había|habías|habíamos|habían|haya|hayas|hayan|hubiera|hubieras|hubieran|habré|habrá|habría|haber|habiendo) (?<x>echo)\\b'),
    fix: to('hecho'),
  },
  { id: 'HECHO_DE_MENOS', kind: 'grammar', message: '«Echar de menos» es del verbo echar, sin hache.', re: re('\\b(?<x>hecho) de menos\\b'), fix: to('echo') },
  {
    id: 'HALLA_HAYA', kind: 'grammar', message: '«Haya» es del verbo haber; «halla», de hallar (encontrar).',
    re: re(`\\b(?<x>halla|hallas|hallan) (?:${PART})\\b`), fix: lowerMap({ halla: 'haya', hallas: 'hayas', hallan: 'hayan' }),
  },
  { id: 'HAIGA', kind: 'grammar', message: '«Haiga» es una forma vulgar: se dice «haya».', re: re('\\b(?<x>haiga|haigas|haigan|háyamos)\\b'), fix: lowerMap({ haiga: 'haya', haigas: 'hayas', haigan: 'hayan', 'háyamos': 'hayamos' }) },
  { id: 'NADIES', kind: 'grammar', message: '«Nadie» no tiene plural.', re: re('\\b(?<x>nadies)\\b'), fix: to('nadie') },
  {
    id: 'HABER_IMPERSONAL', kind: 'grammar', message: 'Con el sentido de «existir», «haber» es impersonal y va en singular.',
    re: re(`\\b(?<x>habían|hubieron|habrán|hayan|habrían|hubieran) (?:${QUANT})\\b`),
    fix: lowerMap({ 'habían': 'había', hubieron: 'hubo', 'habrán': 'habrá', hayan: 'haya', 'habrían': 'habría', hubieran: 'hubiera' }),
  },
  {
    id: 'AY_HAY', kind: 'grammar', message: '«Hay» (verbo haber) lleva hache; «ay» es una exclamación.',
    re: re('\\b(?<x>ay) (?:que|muchos|muchas|mucho|mucha|algo|alguien|nada|nadie|gente|un|una|tiempo|lugar|varios|varias)\\b'), fix: to('hay'),
  },
  {
    id: 'POR_HAY', kind: 'grammar', message: 'Para indicar lugar se escribe «ahí».',
    re: re('\\b(?:por|de|desde|hasta) (?<x>hay)\\b(?!\\s+(?:que|un|una|muchos|muchas|mucho|mucha|algo|alguien|nada|nadie|gente|\\p{N}))'), fix: to('ahí'),
  },
  {
    id: 'HAY_ESTA', kind: 'grammar', message: 'Para indicar lugar se escribe «ahí».',
    re: re('(?<!\\b(?:no|ya|que|si)\\s)\\b(?<x>hay) (?:está|están|estaba|estaban|tenés|tienes|va|van|viene|vienen)\\b'), fix: to('ahí'),
  },
  {
    id: 'SINO_SI_NO', kind: 'grammar', message: 'Si es una condición negativa, va separado: «si no».',
    re: re('\\b(?<x>sino) (?:quiero|querés|quieres|quiere|puedo|podés|puedes|puede|sabés|sabes|sabe|sé|hay|tengo|tenés|tienes|tiene|hacés|haces|hace|venís|vienes|viene|llegás|llegas|llega|vas|va|voy|estás|está|estoy|fuera|querés|te molesta|me equivoco)\\b'),
    fix: to('si no'),
  },
  {
    id: 'VALLA_VAYA', kind: 'grammar', message: '«Vaya» es del verbo ir; «valla» es un cerco.',
    re: re('\\b(?<x>valla|vallas|vallan) (?:a|al|con|bien|mal|tranquilo|tranquila|rápido)\\b'), fix: lowerMap({ valla: 'vaya', vallas: 'vayas', vallan: 'vayan' }),
  },
  { id: 'TUBO_TUVO', kind: 'grammar', message: '«Tuvo» es del verbo tener; «tubo» es un caño.', re: re('\\b(?<x>tubo) que\\b'), fix: to('tuvo') },
  {
    id: 'IVA_IBA', kind: 'grammar', message: '«Iba» (del verbo ir) se escribe con be.',
    re: re('\\b(?<x>iva|ivas|ivan|ivamos|ívamos) a\\b', ''), fix: lowerMap({ iva: 'iba', ivas: 'ibas', ivan: 'iban', ivamos: 'íbamos', 'ívamos': 'íbamos' }),
  },
  {
    id: 'VEZ', kind: 'grammar', message: '«Vez» (ocasión) se escribe con zeta; «ves» es del verbo ver.',
    re: re('\\b(?:tal|a la|otra|una|cada|alguna|esta|primera|última|segunda|en|de) (?<x>ves)\\b'), fix: to('vez'),
  },
  {
    id: 'JUNTAS_SEPARADAS', kind: 'grammar', message: 'Esta expresión se escribe separada.',
    re: re('\\b(?<x>aveces|enserio|apesar|almenos|porsupuesto|talvez|osea|deacuerdo|sinembargo|porfavor|asique|asíque|atravez|atravéz|nose|enfin|derrepente|aparte de que)\\b'),
    fix: lowerMap({
      aveces: 'a veces', enserio: 'en serio', apesar: 'a pesar', almenos: 'al menos', porsupuesto: 'por supuesto', talvez: 'tal vez', osea: 'o sea',
      deacuerdo: 'de acuerdo', sinembargo: 'sin embargo', porfavor: 'por favor', asique: 'así que', 'asíque': 'así que', atravez: 'a través',
      'atravéz': 'a través', nose: 'no sé', enfin: 'en fin', derrepente: 'de repente',
    }),
  },
  { id: 'A_TRAVEZ', kind: 'grammar', message: 'Se escribe «a través», con ese y tilde.', re: re('\\b(?<x>a travez|a travéz|a traves)\\b'), fix: to('a través') },
  { id: 'OSEA_TILDE', kind: 'grammar', message: '«O sea» va separado y sin tilde («ósea» es «de hueso»).', re: re('(?:^|(?<=[.!?¿¡,]\\s*))(?<x>ósea)(?=\\s*(?:,|que\\b))'), fix: to('o sea') },
  {
    id: 'SOBRETODO', kind: 'grammar', message: 'Con el sentido de «especialmente» se escribe separado: «sobre todo».',
    re: re('\\b(?<x>sobretodo)\\b(?=\\s+(?:cuando|si|porque|en|el|la|los|las|que|me|te|lo|con|para|por|a)\\b|\\s*,)'), fix: to('sobre todo'),
  },
  {
    id: 'MUY_MEJOR', kind: 'grammar', message: '«Mejor» y «peor» ya son comparativos: no llevan «muy» ni «más».',
    re: re('\\b(?<x>(?:muy|más|mas) (?:mejor|peor|mejores|peores))\\b'),
    fix: (s) => {
      const [q, w] = s.split(/\s+/);
      return q!.toLowerCase() === 'muy' ? [`mucho ${w}`] : [w!];
    },
  },
  {
    id: 'DEQUEISMO', kind: 'grammar', message: 'Dequeísmo: este verbo no lleva «de» antes de «que».',
    re: re('\\b(?:pienso|piensa|piensan|pensás|piensas|pensé|creo|cree|creen|creés|crees|creemos|creía|opino|opina|considero|supongo|imagino|parece|dijo|dije|dijeron|dicen|resulta|es posible|es probable|espero|esperamos|me contó|me contaron|afirmó|aseguró|dice|digo|decía|decían|dijiste|decís|me dijo|afirma|afirman|asegura|aseguran|sostiene|sostuvo|comentó|comentaron|manifestó|expresó|declaró|pensaba|creemos|negó|confirmó|confirmaron) (?<x>de que)\\b'),
    fix: to('que'),
    // «Se aseguró de que», «me convencí de que» están bien.
    keep: (t, start) => !/(?<!\p{L})(?:me|te|se|nos) (?:asegur|neg|confirm|afirm)\p{L}*\s+$/iu.test(t.slice(Math.max(0, start - 30), start)),
  },
  {
    id: 'QUEISMO', kind: 'grammar', message: 'Queísmo: esta expresión lleva «de» antes de «que».',
    re: re('\\b(?:me acuerdo|te acordás|te acuerdas|se acuerda|nos acordamos|me olvidé|te olvidaste|se olvidó|me di cuenta|te diste cuenta|se dio cuenta|nos dimos cuenta|darse cuenta|estoy seguro|estoy segura|estás seguro|estás segura|está seguro|está segura|estamos seguros|a pesar|en caso|con tal|me alegro|me enteré|te enteraste|se enteró|no cabe duda|me olvido|tengo ganas|tenés ganas|me arrepiento|me arrepentí|se arrepintió|me convencí|me convenció|se convenció|estoy convencido|estoy convencida|me percaté|se percató|te percataste|se jacta|se jactó|se queja|se quejan|se quejó|se quejaron|me quejo|me encargo|se encargó|te aseguraste|me aseguré|no me acuerdo|depende|a condición|a pesar) (?<x>que)\\b'),
    fix: to('de que'),
  },
  // Régimen de «Conjugar es fácil»: insistir, confiar, consistir y coincidir llevan «en».
  {
    id: 'QUEISMO_EN', kind: 'grammar', message: 'Este verbo lleva «en» antes de «que».',
    re: re('\\b(?:insisto|insistís|insiste|insisten|insistió|insistieron|insistía|insistimos|confío|confiás|confía|confían|confiamos|coincido|coinciden|coincidimos|coincidieron|coincidió) (?<x>que)\\b'),
    fix: to('en que'),
  },
  {
    id: 'CONSISTIR_DE', kind: 'grammar', message: '«Consistir» lleva la preposición «en».',
    re: re('\\b(?:consiste|consisten|consistía|consistían|consistió|consistieron|consistirá|consistir) (?<x>de)\\b(?!\\s+(?:hecho|por sí|todas|todos|alguna|algún|esta|este|manera|forma)\\b)'),
    fix: to('en'),
  },

  // --- Pronombres (El pronombre, Álvarez Martínez) ---
  {
    id: 'ME_SE', kind: 'grammar', message: 'El orden es «se me», «se te»: el «se» va primero.',
    re: re('\\b(?<x>(?:me|te) se)(?= \\p{Ll}{3,})'),
    fix: (s) => [`${/^\p{Lu}/u.test(s) ? 'Se' : 'se'} ${s.slice(0, 2).toLowerCase()}`],
  },
  {
    id: 'PARA_YO', kind: 'grammar', message: 'Después de una preposición va «mí» o «vos» («ti»), no «yo» ni «tú».',
    re: re(`\\b(?:para|por|sin|contra|hacia|sobre|ante) (?<x>yo|tú)${END}`),
    fix: (s) => (s.toLowerCase() === 'yo' ? ['mí'] : ['vos', 'ti']),
  },
  {
    id: 'CON_MIGO', kind: 'grammar', message: 'Se escribe en una sola palabra: «conmigo», «contigo», «consigo».',
    re: re('\\b(?<x>con (?:migo|tigo|sigo|mí|ti|yo))(?=\\s*(?:[.,;:!?)]|$))'),
    fix: (s) => {
      const w = s.split(/\s+/)[1]!.toLowerCase();
      const c = /^\p{Lu}/u.test(s) ? 'C' : 'c';
      return w === 'sigo' ? [`${c}onsigo`] : w === 'tigo' || w === 'ti' ? [`${c}on vos`, `${c}ontigo`] : [`${c}onmigo`];
    },
  },
  {
    id: 'LE_LES', kind: 'grammar', message: '«Le» se refiere a varios: va en plural, «les».',
    re: re(`\\b(?<x>le) (?:${VERBO_LE}) (?:(?!\\p{L}+(?:[aeiáéí]r(?:l[aeo]s?|se|me|te)?) )\\p{L}+ )?a (?:los|las|mis|tus|sus|nuestros|nuestras|estos|estas|esos|esas|todos|todas|ellos|ellas|ustedes)\\b(?!\\s+(?:\\p{N}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|sesenta|noventa|cien|pocos|pocas|apuradas|corridas|trompadas|piñas|patadas|gritos|golpes|tiros|horas|días|meses|luces|efectos|fines))`),
    fix: toCase('les'),
  },
  {
    id: 'ADVERBIO_POSESIVO', kind: 'style', message: 'En un texto formal se prefiere «de mí», «de vos», «de él»… Es de uso coloquial con el posesivo.',
    re: re('\\b(?:delante|detrás|encima|debajo|enfrente|cerca|lejos|arriba|abajo|atrás|adelante|adentro) (?<x>(?:mí[oa]|tuy[oa]|suy[oa]|nuestr[oa]))\\b(?!\\s+\\p{Ll}+(?:ción|dad)\\b)'),
    fix: (s) => ({ m: ['de mí'], t: ['de vos'], s: ['de él', 'de ella', 'de usted'], n: ['de nosotros'] })[s[0]!.toLowerCase()] ?? [],
  },

  // --- Género y número ---
  {
    id: 'EL_AGUA', kind: 'grammar', message: 'Los femeninos que empiezan con «a» tónica llevan «el» en singular («el agua fría»).',
    re: re(`\\b(?<x>[Ll]a (?:${A_TONICA}))\\b(?!\\s+(?:mater|máter)\\b)`, ''),
    fix: (s) => [s.replace(/^la/, 'el').replace(/^La/, 'El')],
  },
  {
    id: 'ESTA_AGUA', kind: 'grammar', message: 'Es un sustantivo femenino: solo «el» y «un» van en masculino; el resto, en femenino («esta agua», «toda el agua»).',
    re: re(`\\b(?<x>(?:[Ee]ste|[Ee]se|[Aa]quel|[Oo]tro|[Mm]ucho|[Pp]oco|[Nn]uestro|[Tt]odo|[Tt]odo el|el mismo|del mismo|al mismo) (?:${A_TONICA}))\\b`, ''),
    fix: (s) => [
      s.replace(/^([Ee]st|[Ee]s)e(?= )/, '$1a').replace(/^([Aa]quel)(?= )/, '$1la').replace(/^([Oo]tr|[Mm]uch|[Pp]oc|[Nn]uestr|[Tt]od)o(?= )/, '$1a')
        .replace(/^el mismo/, 'la misma').replace(/^del mismo/, 'de la misma').replace(/^al mismo/, 'a la misma'),
    ],
  },
  {
    id: 'AGUA_FRIA', kind: 'grammar', message: 'Aunque lleve «el», es un sustantivo femenino: el adjetivo va en femenino («el agua fría»).',
    re: re(`\\b(?:el|un|del|al) (?:${A_TONICA})(?: (?:está|es|estaba|era|quedó|sigue|salió)(?: muy)?)? (?<x>${ADJ_AGUA})\\b`),
    fix: (s) => [s.replace(/o$/, 'a')],
  },
  {
    id: 'PRIMER_FEM', kind: 'grammar', message: '«Primer» y «tercer» van solo delante de masculinos: «la primera vez».',
    re: re('\\b(?:la|una|mi|tu|su|esta|esa|en|por) (?<x>primer|tercer) (?=(?:vez|parte|etapa|semana|hora|fecha|persona|cosa|mujer|dama|ministra|reunión|versión|edición|audiencia|instancia|cuota|clase|noche|página|impresión|línea|vuelta|temporada|prueba|empresa|casa|novia|nota|entrega|sesión|jornada|visita|oportunidad|opción)\\b)'),
    fix: (s) => [`${s}a`],
  },
  {
    id: 'APOCOPE', kind: 'grammar', message: 'Delante de un sustantivo masculino se acorta: «primer día», «buen hombre», «algún problema».',
    re: re('\\b(?<x>primero|tercero|bueno|malo|alguno|ninguno|veintiuno|treinta y uno|cuarenta y uno|cincuenta y uno) (?=(?:día|mes|año|días|meses|años|piso|puesto|lugar|paso|capítulo|grado|problema|hombre|hijo|amigo|momento|modo|motivo|caso|pesos|trabajo|error|inconveniente|cliente|producto)\\b)'),
    fix: (s) => [s.endsWith('uno') ? s.replace(/uno$/, 'ún').replace(/( y )ún$/, '$1un') : s.slice(0, -1)],
    // «Es bueno día por medio», «lo primero días después»: solo si no hay un verbo o un «lo» justo antes.
    keep: (t, start) => !/(?<!\p{L})(?:lo|es|era|fue|más|muy|el|del|al)\s+$/iu.test(t.slice(Math.max(0, start - 6), start)) || /^(?:primero|tercero)/i.test(t.slice(start)) && /(?<!\p{L})(?:el|del|al)\s+$/iu.test(t.slice(Math.max(0, start - 6), start)),
  },
  {
    id: 'UNA_FEMENINO', kind: 'grammar', message: 'Delante de un femenino el número termina en «una»: «veintiuna personas».',
    re: re('\\b(?<x>veintiún|(?:treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa) y un) (?:personas|mujeres|horas|semanas|empresas|cuotas|páginas|causas|cosas|veces|localidades|provincias|unidades|facturas|escuelas|familias|víctimas|toneladas)\\b'),
    fix: (s) => [s.replace(/ún$/, 'una').replace(/un$/, 'una')],
  },
  {
    id: 'CUALQUIER', kind: 'grammar', message: 'Delante de un sustantivo es «cualquier».',
    re: re('\\b(?<x>cualquiera) (?:persona|cosa|día|momento|lugar|hora|tipo|manera|forma|otro|otra|caso|problema|duda|consulta|cliente|empresa|parte|motivo)\\b'),
    fix: toCase('cualquier'),
  },

  // --- Verbos (Conjugar es fácil: «Habían muchos niños», «Hacen meses que vine») ---
  {
    id: 'HABER_PLURAL', kind: 'grammar', message: 'Con el sentido de «existir», «haber» es impersonal y va en singular: «había cosas», «hubo problemas».',
    re: re(`\\b(?<x>habían|hubieron|habrán|habrían|hayan|(?:van|iban) a haber|(?:pueden|podrían|podían|deben|deberían|suelen) haber) (?:${PLURAL_COSA})\\b`),
    fix: (s) => {
      const w = s.toLowerCase();
      const uno = { 'habían': 'había', hubieron: 'hubo', 'habrán': 'habrá', 'habrían': 'habría', hayan: 'haya' }[w] ?? w.replace(/^van/, 'va').replace(/^iban/, 'iba').replace(/^(\S+)n haber/, '$1 haber');
      return [/^\p{Lu}/u.test(s) ? uno.charAt(0).toUpperCase() + uno.slice(1) : uno];
    },
  },
  {
    id: 'HACE_TIEMPO', kind: 'grammar', message: 'Para el tiempo transcurrido, «hacer» va en singular: «hace dos años».',
    re: re('\\b(?<x>hacen|hacían) (?=(?:como |casi |ya |más de )?(?:\\p{N}+|unos|unas|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|varios|varias|muchos|muchas|pocos|pocas|algunos|algunas)? ?(?:días|semanas|meses|años|horas|minutos|siglos|décadas) (?:que|atrás)\\b)'),
    fix: (s) => [s.slice(0, -1)],
    // «Los que hacen dos horas que…» no: ahí hay un sujeto en plural.
    keep: (t, start) => !/(?:que|los|las|ellos|ellas|ustedes)\s+$/iu.test(t.slice(Math.max(0, start - 9), start)),
  },
  {
    id: 'YO_IRREGULAR', kind: 'grammar', message: 'Es un verbo irregular: «yo conduje», «yo traduje», «yo quepo».',
    re: re('\\byo (?:no )?(?:me |te |lo |la |los |las |le |les )?(?<x>(?:con|pro|tra|re|in|de|se|intro|repro)ducí|cabo)\\b'),
    fix: (s) => [s === 'cabo' ? 'quepo' : s.replace(/ducí$/, 'duje')],
  },
  {
    id: 'CONTRA_MAS', kind: 'grammar', message: 'Lo correcto es «cuanto más…, más…».',
    re: re('(?<=^|[.,;:!?¿¡\\n(]\\s*|\\b(?:que|y|porque|pero) )(?<x>contra|entre) (?=(?:más|menos|mejor|peor) (?:\\p{L}+ ?){1,8}, ?(?:más|menos|mejor|peor)\\b)'),
    fix: toCase('cuanto'),
  },

  // «Es medica», «el numero», «una practica»: sin tilde son formas de verbo (él medica, numero, practica),
  // así que el diccionario no las marca; después de artículo, posesivo o «es/era/soy», van como sustantivo o adjetivo.
  {
    id: 'TILDE_SUSTANTIVO', kind: 'grammar', message: 'Como sustantivo o adjetivo, esta palabra lleva tilde.',
    re: re(`(?:${DET_TILDE}|(?<=\\b(?:${COP}) ))(?<x>${Object.keys(ESDR).join('|')})\\b`),
    fix: lowerMap(ESDR),
  },
  {
    id: 'TILDE_SIEMPRE', kind: 'grammar', message: 'Esta palabra lleva tilde.',
    re: re(`\\b(?<x>${Object.keys(TILDE_SIEMPRE).join('|')})\\b`), fix: sameCase(TILDE_SIEMPRE),
    // Con mayúscula en el medio de la oración es un título o una marca («Magnifica Humanitas», «Linea Time»).
    keep: (t, start, span) => !/^\p{Lu}/u.test(span) || (!/^\p{Lu}+$/u.test(span) && atSentenceStart(t, start)),
  },
  {
    // Solo con mayúscula y en el medio de la oración: «Tomas» al empezar puede ser el verbo.
    id: 'NOMBRE_SIN_TILDE', kind: 'grammar', message: 'Este nombre lleva tilde.',
    re: re(`(?<=[\\p{L},] )(?<x>${Object.keys(NOMBRE_CON_TILDE).join('|')})\\b`, ''), fix: (s) => [NOMBRE_CON_TILDE[s]!],
    // «Bank of America» está bien: «América» solo después de una preposición castellana o antes de «Latina», «del Sur»…
    keep: (t, start, span) => span !== 'America' || /(?<!\p{L})(?:en|de|a|por|toda|para|hacia|desde)\s+$/iu.test(t.slice(Math.max(0, start - 8), start)) || /^\s+(?:Latina|del Sur|del Norte|Central)(?!\p{L})/u.test(t.slice(start + span.length)),
  },
  {
    // «Se agoto»: con «se» pegado al verbo, la forma en -o solo puede ser el pasado («se lo dejo» sí puede ser «yo»).
    id: 'SE_PASADO', kind: 'grammar', message: 'Es un verbo en pasado: lleva tilde («se agotó»).',
    re: re('\\bse (?<x>\\p{Ll}{2,}[^\\p{Lu}áéíóú\\s]o)\\b', ''),
    fix: (s) => [`${s.slice(0, -1)}ó`],
    keep: (_t, _s, span, known) => !!known && !/^(?:cr|gu|f|l|p)io$/.test(span) && known(`${span.slice(0, -1)}ó`) && known(`${span.slice(0, -1)}ar`),
  },
  {
    id: 'AUN_TODAVIA', kind: 'grammar', message: 'Cuando significa «todavía», «aún» lleva tilde.',
    re: re('\\b(?<x>aun) (?:no|falta|faltan|queda|quedan|hay|sigue|siguen|está|están|se|más|menos|mayor|mejor|peor)\\b'), fix: sameCase({ aun: 'aún' }),
  },
  {
    id: 'INTERROGATIVO_INDIRECTO', kind: 'grammar', message: 'En preguntas indirectas («no sé dónde», «explicó cómo»), el interrogativo lleva tilde.',
    re: re('\\b(?:(?:saber|sabés|sabe|sabemos|saben|sabía|sabían|averiguar|averiguó|preguntó|preguntan|preguntaba|pregunté|no sé|no entiendo|descubrir) (?<x>como|donde|quien|quienes|cual|cuales|cuanto|cuanta|cuantos|cuantas|cuando)|(?:explicó|explica|explicar|mostró|muestra|mostrar|contó|contar|ver|detalló|reveló|analizar|conocé|mirá|entender|aprender) (?<y>como) (?=(?:se|es|son|fue|era|va|van|está|están|funciona|funcionan|hacer|hacen|hace|evitar|usar|lograr|llegar|llegó|viven|vive|hay|quedó|quedan|será)\\b))(?!\\p{L})(?! (?:sea|fuera|máximo|mínimo|mucho|antes|siempre|nunca|nadie|para|un|una|parte|consecuencia|resultado|si|concepto|buen)\\b)'),
    fix: sameCase(ACCENT),
  },
  {
    id: 'MAS_CANTIDAD', kind: 'grammar', message: 'Si indica cantidad, «más» lleva tilde. «Mas» sin tilde equivale a «pero».',
    re: re('(?<![,;]\\s*)\\b(?<x>mas)\\b'), fix: to('más'),
  },

  // --- Estilo ---
  { id: 'EN_BASE_A', kind: 'style', message: 'Se recomienda «con base en» o «a partir de».', re: re('\\b(?<x>en base a)\\b'), fix: to('con base en', 'a partir de') },
  { id: 'BAJO_PUNTO_DE_VISTA', kind: 'style', message: 'Se recomienda «desde el punto de vista».', re: re('\\b(?<x>bajo el punto de vista)\\b'), fix: to('desde el punto de vista') },
  { id: 'DE_ACUERDO_A', kind: 'style', message: 'Se recomienda «de acuerdo con».', re: re('\\b(?<x>de acuerdo a)\\b'), fix: to('de acuerdo con') },
  {
    id: 'REDUNDANCIA', kind: 'style', message: 'Redundancia: una de las palabras ya dice lo mismo.',
    re: re('\\b(?<x>(?:subir|subí|subió|sube|suben|subimos|subo) arriba|(?:bajar|bajé|bajó|baja|bajan|bajamos|bajo) abajo|(?:salir|salí|salió|sale|salen|salimos|salgo) afuera|(?:entrar|entré|entró|entra|entran|entramos|entro) adentro|volver a repetir|lapso de tiempo|mas sin embargo|más sin embargo|hace \\p{N}+ (?:años|meses|días|semanas) atrás)\\b'),
    fix: (s) => {
      const t = s.replace(/\s+(arriba|abajo|afuera|adentro|atrás)$/iu, '').replace(/^volver a repetir$/iu, 'repetir').replace(/^lapso de tiempo$/iu, 'lapso').replace(/^m[aá]s sin embargo$/iu, 'sin embargo');
      return t !== s ? [t] : [];
    },
  },
];

export const RULE_IDS = RULES.map((r) => r.id);
// Las marcas que no salen de una regla escrita (contexto, signos de apertura, comas) también se pueden
// ignorar o apagar: cada tipo cuenta como una regla propia.
export const KIND_RULES: Record<string, { id: string; message: string }> = {
  spell: { id: 'ORTOGRAFIA', message: 'Palabra que no está en el diccionario (solo se puede ignorar caso por caso).' },
  context: { id: 'CONTEXTO', message: 'Palabra que existe pero no suele ir después de la anterior (revisión por contexto).' },
  punct: { id: 'SIGNOS_APERTURA', message: 'Falta el signo de apertura ¿ o ¡.' },
  coma: { id: 'COMAS', message: 'Coma que falta o sobra.' },
  ia: { id: 'IA_REDACCION', message: 'Revisión de la redacción con la IA de Chrome (palabras que faltan o sobran, concordancia).' },
  sentido: { id: 'IA_SENTIDO', message: 'Aviso de la IA cuando lo escrito no es coherente (se contradice o no tiene sentido).' },
};
export const ruleOf = (r: { rule?: string; kind?: string }) => r.rule ?? KIND_RULES[r.kind ?? 'spell']?.id;
// La ortografía no se apaga entera: solo se ignora un caso (o se agrega la palabra al diccionario).
export const canDisable = (rule: string | undefined) => !!rule && rule !== KIND_RULES.spell!.id;
export const ruleMessage = (id: string) => RULES.find((r) => r.id === id)?.message ?? Object.values(KIND_RULES).find((k) => k.id === id)?.message;

// ¿La palabra que empieza en start abre una oración o un párrafo?
export function atSentenceStart(text: string, start: number): boolean {
  const before = text.slice(0, start);
  if (/^[ \t]*$/.test(before) || /\n[ \t]*$/.test(before)) return true;
  const m = /([\p{L}.]*)[.!?]\s+$/u.exec(before);
  if (!m || /\.\.\s+$/.test(before) || TRAS_BSAS.test(before.trimEnd())) return false;
  const last = m[1]!.replace(/\.$/, '').toLowerCase();
  return !(before.trimEnd().endsWith('.') && ABBR.has(last));
}

// Corrección suave: sin las marcas de estilo. La mayúscula al empezar y después del punto se exige siempre.
export function applyLevel<T extends Range>(ranges: T[], level: 'estricto' | 'suave'): T[] {
  if (level === 'estricto') return ranges;
  return ranges.filter((r) => r.kind !== 'style');
}

/** known: el diccionario, para las reglas que necesitan saber si una forma existe (sin él, esas reglas no marcan). */
export function findRules(text: string, lang: Base = 'es', known?: Known): RuleRange[] {
  const prose = mask(text);
  const out: RuleRange[] = [];
  const taken: Array<[number, number]> = [];
  for (const rule of RULES) {
    if (lang !== 'es' && !UNIVERSAL.has(rule.id)) continue;
    rule.re.lastIndex = 0;
    for (const m of prose.matchAll(rule.re)) {
      const [start, end] = m.indices?.groups?.x ?? m.indices?.groups?.y ?? [m.index, m.index + m[0].length];
      if (end <= start) continue;
      const span = text.slice(start, end);
      if (span.includes('\u0001') || prose.slice(start, end).includes('\u0001')) continue;
      if (rule.keep && !rule.keep(prose, start, span, known)) continue;
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      const suggestions = rule.fix(span, prose.slice(Math.max(0, start - 120), start)).filter((s) => s !== span);
      if (!suggestions.length) continue;
      taken.push([start, end]);
      out.push({ word: span, start, end, kind: rule.kind, rule: rule.id, message: rule.message, suggestions });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
