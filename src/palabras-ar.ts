// Palabras de uso común en la Argentina (trabajo, trámites, oficina, habla diaria) que es_AR no trae,
// como «relevamiento» o «agendar». Los verbos -ar se conjugan en las formas más usadas, con voseo.

const SUSTANTIVOS = [
  'relevamiento', 'gerenciamiento', 'diligenciamiento', 'emprendimiento', 'parametrización', 'tercerización',
  'trazabilidad', 'usabilidad', 'monotributo', 'mipyme', 'remisería', 'subte', 'laburo', 'laburante', 'changa',
];

const ADJETIVOS = ['jubilatorio', 'jubilatoria', 'interjurisdiccional', 'interempresarial', 'gerencial'];

const VERBOS = [
  'agendar', 'reagendar', 'reprogramar', 'referenciar', 'parametrizar', 'customizar', 'gerenciar', 'tercerizar', 'laburar',
  'googlear', 'clickear', 'cliquear', 'scrollear', 'destildar', 'mailear', 'whatsappear',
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
  ...SUSTANTIVOS.flatMap((w) => [w, plural(w)]),
  ...ADJETIVOS.flatMap((w) => [w, plural(w)]),
  ...VERBOS.flatMap(conjugar),
];
