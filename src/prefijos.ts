// Palabras con prefijo que es_AR no trae, sobre todo verbos: «reprogramar», «reformular», «desregular»,
// «reinterpretar», «exministro». Se aceptan si lo que queda sin el prefijo es una palabra que existe
// (también conjugada con voseo o con pronombres: «reprogramalo»). La base tiene que tener 5 letras
// o más, para no aceptar typos cortos que por casualidad empiezan como un prefijo.
type Known = (word: string) => boolean;

const PREFIJOS = [
  're', 'des', 'pre', 'auto', 'ex', 'co', 'inter', 'intra', 'sobre', 'sub', 'super', 'súper', 'anti', 'contra',
  'multi', 'semi', 'mini', 'micro', 'macro', 'hiper', 'post', 'pos', 'vice', 'extra', 'ultra', 'neo', 'tele',
  'bio', 'eco', 'ciber', 'geo', 'infra', 'mega', 'retro', 'trans', 'tras',
].sort((a, b) => b.length - a.length);

export function isPrefixed(word: string, known: Known): boolean {
  const w = word.toLowerCase();
  for (const p of PREFIJOS) {
    if (!w.startsWith(p)) continue;
    const base = w.slice(p.length);
    if (base.length < 5) continue;
    // «sobrerrepresentación»: tras el prefijo la r se escribe doble.
    if (known(base) || (base.startsWith('rr') && known(base.slice(1)))) return true;
  }
  return false;
}
