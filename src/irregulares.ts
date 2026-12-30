// Verbos irregulares conjugados como si fueran regulares: «andé» → «anduve», «conducieron» → «condujeron»,
// «abrido» → «abierto», «apreto» → «aprieto». El diccionario ya marca esas formas, pero por parecido sugería
// otra palabra («ande», «consumieron», «abrigo»). Modelos y verbos: «Conjugar es fácil» (González Hermoso, Edelsa).

// Pretéritos fuertes: raíz del infinitivo → raíz del pasado, con los prefijos que forman otros verbos.
// Con jota, la tercera del plural es «-eron» («trajeron»).
const PASADOS: Array<[raiz: string, conj: 'a' | 'i', fuerte: string, prefijos: string, ella?: string]> = [
  ['and', 'a', 'anduv', '|des'],
  ['est', 'a', 'estuv', ''],
  ['ten', 'i', 'tuv', '|abs|con|de|entre|man|ob|re|sos'],
  ['ven', 'i', 'vin', '|a|con|contra|de|inter|pre|pro|sobre|re'],
  ['pon', 'i', 'pus', '|ante|com|contra|de|descom|dis|ex|im|indis|inter|o|pos|predis|presu|pro|recom|re|sobre|su|super|tras|yuxta'],
  ['hac', 'i', 'hic', '|des|re|contra', 'hizo'],
  ['satisfac', 'i', 'satisfic', '', 'satisfizo'],
  ['dec', 'i', 'dij', '|contra|des|pre|ben|mal'],
  ['duc', 'i', 'duj', 'a|con|de|in|intro|pro|re|recon|repro|se|tra'],
  ['tra', 'i', 'traj', '|abs|a|con|dis|ex|re|retro|sus'],
  ['quer', 'i', 'quis', ''],
  ['pod', 'i', 'pud', ''],
  ['sab', 'i', 'sup', ''],
  ['cab', 'i', 'cup', ''],
];
const FORMAS: Array<[a: string, i: string, fuerte: string]> = [
  ['é', 'í', 'e'], ['aste', 'iste', 'iste'], ['ó', 'ió', 'o'], ['amos', 'imos', 'imos'], ['aron', 'ieron', 'ieron'],
  ...['ra', 'ras', 'ran', 'se', 'ses', 'sen'].map((f): [string, string, string] => [`a${f}`, `ie${f}`, `ie${f}`]),
  ['áramos', 'iéramos', 'iéramos'], ['ásemos', 'iésemos', 'iésemos'],
];

// Futuro y condicional: «teneré» → «tendré», «saliría» → «saldría».
const FUTUROS: Array<[string, string, string]> = [
  ['tener', 'tendr', '|abs|con|de|entre|man|ob|re|sos'], ['venir', 'vendr', '|a|con|contra|de|inter|pre|pro|sobre|re'],
  ['poner', 'pondr', '|ante|com|contra|de|dis|ex|im|inter|o|pos|presu|pro|re|sobre|su|super'], ['salir', 'saldr', '|sobre'],
  ['hacer', 'har', '|des|re'], ['decir', 'dir', '|contra'], ['satisfacer', 'satisfar', ''], ['valer', 'valdr', '|equi'],
  ['poder', 'podr', ''], ['saber', 'sabr', ''], ['caber', 'cabr', ''], ['querer', 'querr', ''], ['haber', 'habr', ''],
];
const FINALES = ['é', 'ás', 'á', 'emos', 'án', 'ía', 'ías', 'íamos', 'ían'];

const PARTICIPIOS: Array<[string, string, string]> = [
  ['abrido', 'abierto', '|entre|re'], ['cubrido', 'cubierto', '|des|en|re'], ['scribido', 'scrito', 'e|de|in|pre|pro|re|su|tran|ad|circun'],
  ['rompido', 'roto', ''], ['volvido', 'vuelto', '|de|en|re|desen'], ['solvido', 'suelto', 'ab|di|re'], ['ponido', 'puesto', '|ante|com|contra|de|descom|dis|ex|im|inter|o|pos|predis|presu|pro|re|sobre|su|super'],
  ['hacido', 'hecho', '|des|re'], ['satisfacido', 'satisfecho', ''], ['morido', 'muerto', ''], ['veído', 'visto', '|pre'], ['veido', 'visto', '|pre'],
  ['dicido', 'dicho', '|contra|pre'],
];

// Presentes con diptongo. Las listas son las de los modelos «pensar», «perder», «sentir», «contar», «mover» y «cocer».
const E_IE = {
  ar: 'acertar acrecentar alentar apretar asentar aserrar atravesar calentar cerrar comenzar confesar denegar desalentar desenterrar desmembrar despertar desplegar desterrar empezar encerrar encomendar enmendar enterrar escarmentar fregar gobernar helar manifestar merendar negar pensar plegar quebrar recalentar recomendar refregar regar remendar renegar replegar restregar reventar segar sembrar sentar serrar sosegar temblar tentar tropezar',
  er: 'ascender atender condescender defender desatender descender encender entender extender heder perder querer tender trascender verter',
  ir: 'adherir advertir arrepentir consentir convertir desmentir diferir digerir divertir herir hervir inferir ingerir interferir invertir mentir pervertir preferir referir requerir revertir sentir sugerir transferir',
};
const O_UE = {
  ar: 'acordar acostar almorzar apostar aprobar avergonzar colar colgar comprobar concordar consolar contar costar degollar demostrar desaprobar descolgar descontar encontrar esforzar forzar mostrar poblar probar recordar reforzar renovar revolcar rodar rogar soldar soltar sonar soñar tostar tronar volar volcar',
  er: 'cocer conmover devolver disolver doler envolver llover moler morder mover oler promover remover resolver retorcer revolver soler torcer volver poder',
  ir: 'dormir morir',
};
// Raíz que se escribe distinto delante de la vocal que sigue («cocer»: cuezo, cueza; «colgar»: cuelgue; «forzar»: fuerce).
const antesDe = (raiz: string, conj: string, final: string): string => {
  if (conj !== 'ar') return /^[ao]/.test(final) ? raiz.replace(/c$/, 'z') : raiz;
  return final.startsWith('e') ? raiz.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/z$/, 'c') : raiz;
};
const PRESENTE: Record<string, string[]> = { ar: ['o', 'as', 'a', 'an', 'e', 'es', 'en'], er: ['o', 'es', 'e', 'en', 'a', 'as', 'an'], ir: ['o', 'es', 'e', 'en', 'a', 'as', 'an'] };

// Sueltas: «-go», «-zco», y las que se oyen a cada rato.
const SUELTAS: Record<string, string> = {
  dició: 'dijo', dicieron: 'dijeron', maldició: 'maldijo', maldicieron: 'maldijeron', bendició: 'bendijo', bendicieron: 'bendijeron', maldicí: 'maldije', bendicí: 'bendije',
  neva: 'nieva', neve: 'nieve', sabo: 'sé', preveer: 'prever', preveyó: 'previó', preveyeron: 'previeron', preveyendo: 'previendo', preveyera: 'previera', preveé: 'prevé', preveen: 'prevén', prevee: 'prevé', previeno: 'prevengo',
  satisfazco: 'satisfago', satisfazca: 'satisfaga', satisfazo: 'satisfago', satisfació: 'satisfizo', conduzo: 'conduzco', produzo: 'produzco', traduzo: 'traduzco', conozo: 'conozco', conoza: 'conozca',
  cuezco: 'cuezo', cuezca: 'cueza', cuezcan: 'cuezan', tuezco: 'tuerzo', juegé: 'jugué', juge: 'jugué',
  quepió: 'cupo', quepé: 'cupe', supió: 'supo', trayí: 'traje', trayó: 'trajo', trayeron: 'trajeron', truje: 'traje', trujo: 'trajo', trujeron: 'trajeron', vinió: 'vino', ponió: 'puso', oyí: 'oí', cayí: 'caí', leyí: 'leí',
};

let mapas: { seguras: Map<string, string[]>; diptongos: Map<string, string[]> } | undefined;
function armar() {
  let m = new Map<string, string[]>();
  const seguras = m;
  const diptongos = new Map<string, string[]>();
  const poner = (mal: string, bien: string) => {
    if (mal === bien) return;
    const ya = m.get(mal);
    if (!ya) m.set(mal, [bien]);
    else if (!ya.includes(bien)) ya.push(bien);
  };
  for (const [mal, bien] of Object.entries(SUELTAS)) poner(mal, bien);
  for (const [raiz, conj, fuerte, prefijos, ella] of PASADOS) {
    for (const p of prefijos.split('|')) {
      for (const [a, i, f] of FORMAS) {
        // «Andamos» también es presente.
        if (a === 'amos' && conj === 'a') continue;
        const mal = `${p}${raiz}${conj === 'a' ? a : i}`;
        const bien = f === 'o' && ella ? ella : `${fuerte}${fuerte.endsWith('j') ? f.replace(/^i([eé])/, '$1') : f}`;
        poner(mal, `${p}${bien}`);
      }
    }
  }
  for (const [mal, bien, prefijos] of FUTUROS) for (const p of prefijos.split('|')) for (const f of FINALES) poner(`${p}${mal}${f}`, `${p}${bien}${f}`);
  for (const [mal, bien, prefijos] of PARTICIPIOS) {
    for (const p of prefijos.split('|')) {
      for (const [x, y] of [['o', 'o'], ['a', 'a'], ['os', 'os'], ['as', 'as']] as const) poner(`${p}${mal.slice(0, -1)}${x}`, `${p}${bien.slice(0, -1)}${y}`);
    }
  }
  m = diptongos;
  for (const [lista, vocal, diptongo] of [[E_IE, 'e', 'ie'], [O_UE, 'o', 'ue']] as const) {
    for (const [conj, verbos] of Object.entries(lista)) {
      for (const verbo of verbos.split(' ')) {
        const raiz = verbo.slice(0, -2);
        const at = raiz.lastIndexOf(vocal);
        const cambiada = `${raiz.slice(0, at)}${diptongo}${raiz.slice(at + 1)}`.replace(/^ue/, 'hue').replace(/gue(?=ll|nz)/, 'güe').replace(/^ie/, 'ye');
        for (const f of PRESENTE[conj]!) {
          poner(antesDe(raiz, conj, f) + f, antesDe(cambiada, conj, f) + f);
        }
      }
    }
  }
  return { seguras, diptongos };
}

/** La forma correcta de un verbo irregular mal conjugado; vacío si no es uno de esos errores. */
export function irregular(word: string): string[] {
  mapas ??= armar();
  const w = word.toLowerCase();
  // «Andastes», «ponistes»: además, la ese de más.
  return mapas.seguras.get(w) ?? (/[ai]stes$/.test(w) ? (mapas.seguras.get(w.slice(0, -1)) ?? []) : []);
}

/** «Apreto» → «aprieto», «solda» → «suelda». Aparte, porque también puede faltar la tilde («apretó», «soldá»). */
export function conDiptongo(word: string): string[] {
  mapas ??= armar();
  return mapas.diptongos.get(word.toLowerCase()) ?? [];
}

/** «Cafeses», «sofases», «ajises»: el plural de una palabra aguda terminada en vocal lleva una sola ese. */
export function pluralDoble(word: string, known: (w: string) => boolean): string[] {
  const m = /^(\p{L}{2,}?)([aeio])ses$/u.exec(word.toLowerCase());
  const aguda = m && `${m[1]}${{ a: 'á', e: 'é', i: 'í', o: 'ó' }[m[2]!]}`;
  return aguda && known(aguda) && known(`${aguda}s`) ? [`${aguda}s`] : [];
}

/** Todas las formas correctas que se proponen (para comprobar que el diccionario las conozca). */
export const formasCorrectas = (): string[] => {
  mapas ??= armar();
  return [...new Set([...mapas.seguras.values(), ...mapas.diptongos.values()].flat())];
};
