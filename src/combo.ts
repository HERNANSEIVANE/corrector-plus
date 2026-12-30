// Dos idiomas a la vez (español o portugués + inglés): corrige el principal con todo lo suyo
// (contexto, signos, comas, reglas) y una palabra que existe en el segundo no cuenta como error de ortografía.
// Salvo que al idioma principal solo le falte la tilde: «Jose» existe en inglés, pero en español es «José».
import type { Range } from './check';
import type { SpellEngine } from './engine';
import { fold } from './inflect';

const isSpell = (r: Range) => !r.kind || r.kind === 'spell';

export function combine(primary: SpellEngine, extra: SpellEngine): SpellEngine {
  const knows = (word: string) => !extra.check(word).some(isSpell);
  // La misma palabra con tilde (u otra tilde) que el idioma principal sí conoce.
  const accented = (word: string, userWords?: Iterable<string>) =>
    primary.suggest(word, userWords).filter((s) => s !== word && fold(s) === fold(word) && /^\p{Lu}/u.test(s) === /^\p{Lu}/u.test(word));
  return {
    check(text, userWords, learned) {
      const out: Range[] = [];
      for (const r of primary.check(text, userWords, learned)) {
        if (!isSpell(r) || !knows(r.word)) {
          out.push(r);
          continue;
        }
        // Solo nombres propios del inglés («Jose»): si en minúscula es palabra inglesa («area», «menu»), es inglés.
        const name = /^\p{Lu}\p{Ll}/u.test(r.word) && !knows(r.word.toLowerCase());
        const fix = name ? accented(r.word, userWords) : [];
        if (fix.length) out.push({ ...r, suggestions: fix });
      }
      return out;
    },
    // Primero el idioma principal; las del segundo solo si el principal no tiene ninguna
    // (así un typo en español no se llena de palabras inglesas parecidas).
    suggest(word, userWords, learned, around) {
      const own = primary.suggest(word, userWords, learned, around);
      return own.length ? own : extra.suggest(word, userWords, learned, around);
    },
    setModel: (m) => primary.setModel(m),
    setOpeners: (m) => primary.setOpeners(m),
    setComas: (m) => primary.setComas(m),
  };
}
