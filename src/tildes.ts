// Palabras que sin tilde también son una palabra (casi siempre una forma de verbo que nadie usa), así que el
// diccionario no las marca. Salen de medir, sobre notas de diarios argentinos, qué tildes se escapaban.
const bare = (w: string) => w.replace(/[áéíóú]/gi, (c) => c.normalize('NFD')[0]!);
const map = (words: string) => Object.fromEntries(words.split(' ').map((w) => [bare(w), w]));

/** Se marcan siempre: la forma sin tilde no se usa («petroleo», «dolares», «tenia»). */
export const TILDE_SIEMPRE: Record<string, string> = map(
  'dólar dólares petróleo triángulo triángulos cláusula cláusulas estómago lámpara lámparas monólogo monólogos epílogo prólogo ' +
  'prólogos cronómetro kilómetro kilómetros línea líneas pelícanos pájaros máquina máquinas página páginas rótulo músculo ' +
  'músculos oxígeno óvalo lápices búfalo tenía tenías serían salía éramos varían decrépito decrépita magnífico magnífica ' +
  'simultáneo simultáneas recíproco legítimo ilegítimas próspero náuseas vértebra cúbito',
);

/** Se marcan después de artículo o posesivo: solas pueden ser verbo («tramite», «formula», «arbitro»). */
export const TILDE_TRAS_ARTICULO =
  ('pérdida pérdidas trámite trámites árbitro árbitros fórmula fórmulas capítulo capítulos líderes intérprete intérpretes máscara ' +
  'máscaras matrícula matrículas módulo módulos nómina nóminas género géneros gráfico gráficos gráfica réplicas rúbricas ' +
  'ejército ejércitos tráfico prórroga prórrogas partícipes órdenes tránsito sándwiches láminas órbita órbitas técnico crítica ' +
  'equívoco depósito').split(' ');

/** Nombres propios que sin tilde son otra palabra: se marcan con mayúscula en el medio de la oración. */
export const NOMBRE_CON_TILDE: Record<string, string> = map('Tomás César Lucía Bárbara Mónica Bélgica Pacífico Colón América');
