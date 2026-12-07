// Sustantivos y adjetivos que salen de un verbo que existe y es_AR no trae: «concientización» (concientizar),
// «cuestionamiento» (cuestionar), «invaluable» (valuar), «disfrutable» (disfrutar); y adverbios en -mente de
// un adjetivo que existe («sorpresivamente», «precedentemente»). Para -mente solo terminaciones que no
// se confunden con un verbo sin tilde: «practicamente» (práctica) se sigue marcando.
type Known = (word: string) => boolean;

const VERBALES: Array<[RegExp, string[]]> = [
  [/^(.{3,})aci(?:ón|ones)$/, ['ar']],
  [/^(.{3,})amientos?$/, ['ar']],
  [/^(.{3,})imientos?$/, ['er', 'ir']],
  [/^(.{3,})ables?$/, ['ar']],
  // Tras vocal va con tilde («creíble»): «increible» se sigue marcando.
  [/^(.{2,}[^aeiouáéíóú])ibles?$/, ['er', 'ir']],
];

const ADJ_MENTE = /^(.{3,}(?:nte|ble|al|iva|osa|oria|ada|ida|e|l|z|r))mente$/;
// Con tilde no hay confusión con un verbo: «anímicamente», «mediáticamente».
const TILDE = /[áéíóú]/;

export function isDerived(word: string, known: Known): boolean {
  const w = word.toLowerCase();
  for (const [re, ends] of VERBALES) {
    const m = re.exec(w);
    if (m && ends.some((e) => known(m[1] + e))) return true;
  }
  // in-: «invaluable», «inclaudicable», «indelegable».
  const neg = /^i[nm](.{3,}(?:able|ible)s?)$/.exec(w);
  if (neg && isDerived(neg[1], known)) return true;
  const adv = /^(.{3,})mente$/.exec(w);
  return !!adv && (ADJ_MENTE.test(w) || TILDE.test(adv[1])) && known(adv[1]);
}
