// Verbos con pronombres pegados (victimizarse, dárselo, victimizándose): es_AR no los trae para todos
// los verbos, así que se aceptan si el infinitivo o el gerundio existe.
// También: sugerencias para errores de dos letras («viticimizarse» → «victimizarse»), que nspell no encuentra.
type Known = (word: string) => boolean;

const CLITIC = /(?:me|te|se|nos|os|lo|la|le|los|las|les)$/;
const unaccent = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');

export function isEnclitic(word: string, known: Known): boolean {
  let rest = word.toLowerCase();
  for (let i = 0; i < 2; i++) {
    const c = CLITIC.exec(rest);
    if (!c || c.index < 2) return false;
    rest = rest.slice(0, c.index);
    // Tilde: infinitivo con un pronombre, sin tilde (victimizarse); con dos, con tilde (dárselo);
    // gerundio, siempre con tilde (dándole, victimizándose).
    const stem = unaccent(rest);
    const m = /^(.*)(ar|er|ir|ando|iendo|yendo)$/.exec(stem);
    if (!m || !known(stem)) continue;
    const accented = m[1] + m[2].replace(/[aei](?=r$|ndo$)/, (v) => ({ a: 'á', e: 'é', i: 'í' })[v]!);
    const gerund = m[2].endsWith('ndo');
    if (rest === (gerund || i === 1 ? accented : stem)) return true;
  }
  return false;
}

// Diminutivos (grupito, cafecito, poquito, amiguitos, camioncito): se aceptan si la palabra base existe.
// Sin -ico: en la Argentina no se usa, y hacía pasar adjetivos sin tilde («robotico», «maratonico»).
const DIM = /^(.+?)(?:ec|c)?(?:it|ill)(o|a|os|as)$/;
const ACCENTS: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
export function isDiminutive(word: string, known: Known): boolean {
  const w = word.toLowerCase();
  const m = DIM.exec(w);
  if (!m || w.length < 6) return false;
  const plural = m[2]!.endsWith('s') ? 's' : '';
  const stems = new Set([m[1]!, w.replace(/(?:it|ill)(?:o|a|os|as)$/, '')]);
  const cands: string[] = [];
  for (let st of stems) {
    st = st.replace(/qu$/, 'c').replace(/gu$/, 'g').replace(/c$/, (c) => (/[ei]$/.test(st) ? 'z' : c));
    if (st.length < 2) continue;
    for (const end of ['o', 'a', 'e', '', 'é', 'á']) cands.push(st + end + (plural && end ? 's' : plural ? 'es' : ''));
    // camioncito → camión: la tilde que pierde al agrandarse.
    const v = /([aeiou])([^aeiou]*)$/.exec(st);
    if (v) cands.push(st.slice(0, v.index) + ACCENTS[v[1]!] + v[2] + (plural ? 'es' : ''));
  }
  return cands.some((c) => c.length >= 3 && known(c));
}

const LETTERS = 'abcdefghijklmnñopqrstuvwxyzáéíóúü';

function edits1(w: string): string[] {
  const out: string[] = [];
  for (let i = 0; i <= w.length; i++) {
    const a = w.slice(0, i);
    const b = w.slice(i);
    if (b) out.push(a + b.slice(1));
    if (b.length > 1) out.push(a + b[1] + b[0] + b.slice(2));
    for (const l of LETTERS) {
      if (b) out.push(a + l + b.slice(1));
      out.push(a + l + b);
    }
  }
  return out;
}

// Borrar o dar vuelta letras: lo barato para el segundo paso.
function cheapEdits(w: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < w.length; i++) {
    out.push(w.slice(0, i) + w.slice(i + 1));
    if (i + 1 < w.length) out.push(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
  }
  return out;
}

// Palabras a dos cambios: uno cualquiera y otro de borrar o dar vuelta letras.
export function farSuggestions(word: string, known: Known, max = 5): string[] {
  const w = word.toLowerCase();
  if (w.length < 5 || w.length > 30) return [];
  const found = new Set<string>();
  const first = edits1(w);
  for (const e of first) if (known(e)) found.add(e);
  if (!found.size) {
    for (const e of first) {
      for (const e2 of cheapEdits(e)) {
        if (e2.length >= 3 && known(e2)) found.add(e2);
        if (found.size >= max * 4) break;
      }
      if (found.size >= max * 4) break;
    }
  }
  found.delete(w);
  const upper = /^\p{Lu}/u.test(word);
  // Primero las que empiezan igual y tienen un largo parecido («grupito» no debe dar «repito»).
  const base = unaccent(w);
  const score = (s: string) => (unaccent(s)[0] === base[0] ? 0 : 10) + Math.abs(s.length - w.length);
  const ranked = [...found].sort((a, b) => score(a) - score(b));
  // Si ninguna empieza con la misma letra, no se ofrece nada: son coincidencias sin sentido.
  return ranked.filter((s) => unaccent(s)[0] === base[0]).slice(0, max).map((s) => (upper ? s[0]!.toUpperCase() + s.slice(1) : s));
}
