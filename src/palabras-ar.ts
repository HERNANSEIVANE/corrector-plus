// Palabras de uso común en la Argentina (trabajo, trámites, oficina, habla diaria) que es_AR no trae,
// como «relevamiento» o «agendar». Los verbos salen del corpus argentino del modelo de contexto: los que
// aparecen y el diccionario marcaba. Con prefijo («reprogramar») no hace falta sumarlos: ver prefijos.ts. Los verbos -ar se conjugan en las formas más usadas, con voseo.
import { VERBOS_EXTRA } from './vocabulario-ar';
import { ARGENTINISMOS, CHOCAN, VERBOS_ARGENTINISMOS } from './vocabulario-argentinismos';

const SUSTANTIVOS = [
  'relevamiento', 'gerenciamiento', 'diligenciamiento', 'emprendimiento', 'parametrización', 'tercerización',
  'trazabilidad', 'usabilidad', 'monotributo', 'mipyme', 'remisería', 'subte', 'laburo', 'laburante', 'changa',
  'puntaje', 'repechaje', 'balotaje', 'patrullaje', 'salvataje', 'canotaje', 'modelaje', 'avistaje', 'desfasaje',
  'tiraje', 'empresariado', 'estudiantado', 'videollamada', 'sobrevida', 'intercepción', 'disrupción', 'gentrificación',
  'estanflación', 'gamificación', 'tokenización', 'turistificación', 'parquización', 'semaforización', 'bancarización',
  'peronista', 'peronismo', 'kirchnerista', 'kirchnerismo', 'macrista', 'macrismo', 'menemista', 'menemismo',
  'justicialista', 'justicialismo', 'alfonsinista', 'alfonsinismo', 'antiperonista', 'chavista', 'chavismo',
  'populismo', 'trotskismo', 'stalinismo', 'mediocampista', 'rescatista', 'baterista', 'mundialista', 'ambientalista',
  'panelista', 'medallista', 'ahorrista', 'conferencista', 'ruralista', 'velocista', 'tecladista', 'bandoneonista',
  'censista', 'financista', 'garantista', 'animalista', 'femicida', 'feminicida', 'ausentismo', 'presentismo',
  'asistencialismo', 'emprendedurismo', 'negacionismo', 'negacionista', 'extractivismo', 'coleccionismo',
  'fotoperiodismo', 'gremialismo', 'reduccionismo', 'enoturismo', 'agroturismo', 'multilateralismo',
  // Habla de todos los días.
  'pibe', 'piba', 'chabón', 'chabona', 'quilombo', 'birra', 'fiaca', 'chamuyo', 'bondi', 'birome', 'monoambiente',
  'ananá', 'palta', 'placard', 'joggineta', 'celu', 'compu', 'finde', 'tele', 'profe', 'facu', 'escabio', 'mufa',
  'yeta', 'chanta', 'sorete',
];

const ADJETIVOS = [
  'jubilatorio', 'jubilatoria', 'interjurisdiccional', 'interempresarial', 'gerencial',
  'petiso', 'petisa', 'boludo', 'boluda', 'pelotudo', 'pelotuda', 'trucho', 'grosa', 'cheto', 'cheta', 'berreta',
  'fachero', 'fachera', 'atorranta', 'gila',
];

const VERBOS = [
  'chamuyar', 'flashear', 'escabiar', 'psicopatear', 'coimear', 'porotear', 'farmear', 'maratonear', 'tokenizar', 'anualizar',
  'aleatorizar', 'ternar', 'audicionar', 'matchear', 'fogonear', 'bocetar', 'factorizar', 'desnazificar', 'mensualizar', 'cascotear',
  'accesar', 'agendar', 'aggiornar', 'alivianar', 'arancelar', 'avaluar', 'bancar', 'bardear', 'cacerolear',
  'calefaccionar', 'campeonar', 'cesantear', 'chusmear', 'clicar', 'clickear', 'cliquear', 'complejizar',
  'compostar', 'conceptualizar', 'concesionar', 'concientizar', 'contextualizar', 'customizar', 'demonizar',
  'descontracturar', 'destildar', 'develar', 'diagramar', 'discar', 'dolarizar', 'efectivizar', 'eficientizar',
  'elongar', 'empatizar', 'empoderar', 'encolumnar', 'encriptar', 'escrachar', 'estacionalizar', 'estatizar',
  'exponenciar', 'externalizar', 'federalizar', 'flipar', 'gambetear', 'garpar', 'gerenciar', 'googlear', 'graficar',
  'hackear', 'hegemonizar', 'homogenizar', 'implosionar', 'internalizar', 'invisibilizar', 'judicializar', 'laburar',
  'laudar', 'linkear', 'mailear', 'masajear', 'medicalizar', 'medicar', 'merituar', 'metabolizar', 'monitorear',
  'morfar', 'musicalizar', 'normar', 'operativizar', 'parametrizar', 'parchar', 'permear', 'pesificar', 'pestañar',
  'pivotear', 'plebiscitar', 'ponchar', 'postear', 'potencializar', 'primerear', 'rankear', 'rapear', 'reagendar',
  'recepcionar', 'refaccionar', 'referenciar', 'reprogramar', 'resetear', 'retacear', 'rockear', 'romantizar',
  'saborizar', 'scrollear', 'sesionar', 'señar', 'sociabilizar', 'suplementar', 'surfear', 'telonear', 'tercerizar',
  'tipear', 'traccionar', 'transicionar', 'tuitear', 'twittear', 'vacacionar', 'vapear', 'vehiculizar', 'verbalizar',
  'viabilizar', 'vinificar', 'viralizar', 'virtualizar', 'vivenciar', 'volantear', 'whatsappear',
  // De la lista de verbos de «Conjugar es fácil» (Edelsa) que es_AR no trae.
  'arracimar', 'arrellanar', 'arrobar', 'computarizar', 'contristar', 'desnuclearizar', 'encabezonar', 'engolar', 'engominar', 'estocar',
  'explicotear', 'guisotear', 'herniar', 'mangar', 'matasellar', 'monoptongar', 'narcofinanciar', 'optimar', 'prosternar', 'rembolsar',
  'repanchingar', 'restructurar', 'subjetivar', 'sumariar', 'tarjetear', 'torrefactar', 'xilografiar',
];

function plural(w: string): string {
  if (/[aeiouáéó]$/.test(w)) return `${w}s`;
  if (w.endsWith('z')) return `${w.slice(0, -1)}ces`;
  return `${w.replace(/ón$/, 'on')}es`;
}

// Formas más usadas de un verbo regular -ar, con voseo.
function conjugar(v: string): string[] {
  const r = v.slice(0, -2);
  // Antes de «e», «c» pasa a «qu», «g» a «gu» y «z» a «c» («tercerice», «agende»).
  const re = r.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/z$/, 'c');
  return [
    v, `${r}o`, `${r}ás`, `${r}a`, `${r}amos`, `${r}an`, `${re}é`, `${r}ó`,
    `${r}aron`, `${r}aba`, `${r}aban`, `${r}ado`, `${r}ada`, `${r}ados`, `${r}adas`, `${r}ando`, `${r}á`,
    `${re}e`, `${re}es`, `${re}emos`, `${re}en`, `${r}aré`, `${r}ará`, `${r}aremos`, `${r}arán`, `${r}aría`,
    `${v}lo`, `${v}la`, `${v}los`, `${v}las`,
  ];
}

export const PALABRAS_AR = [
  // Sin tilde desde 2010 (son de una sílaba). Sin plural: «crios» es «críos» mal escrito.
  'crio', 'guio',
  'nieva', 'nievan',
  ...SUSTANTIVOS.flatMap((w) => [w, plural(w)]),
  ...ADJETIVOS.flatMap((w) => [w, plural(w)]),
  ...[...VERBOS, ...VERBOS_EXTRA].flatMap(conjugar),
  ...VERBOS_ARGENTINISMOS.flatMap(conjugar).filter((w) => !CHOCAN.has(w)),
  ...ARGENTINISMOS,
];
