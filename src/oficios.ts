// Profesiones, especialidades, oficios y cargos que es_AR no trae, sobre todo en femenino («infectóloga»,
// «kinesióloga», «camarista»). Van en minúscula (valen también con mayúscula) y con su tilde: así
// «infectologa» sugiere «infectóloga». Los plurales se arman solos (ver plurales()).
const MEDICINA = [
  // -ólogo / -óloga: se generan los dos géneros
  ...['infect', 'kinesi', 'fonoaudi', 'traumat', 'oftalm', 'dermat', 'anestesi', 'neumon', 'onc', 'nefr', 'geront', 'diabet',
    'fleb', 'mast', 'hepat', 'cardi', 'psic', 'odont', 'ginec', 'neur', 'otorrinolaring', 'endocrin', 'reumat', 'hemat', 'ur',
    'gastroenter', 'proct', 'coloproct', 'inmun', 'alerg', 'neonat', 'perinat', 'deport', 'emergent', 'nutri', 'bromat',
    'cosmet', 'radi', 'imagen', 'implant', 'sex', 'crimin', 'odontoestomat', 'neurorradi', 'angi', 'audi', 'pat',
    'citopat', 'toxic', 'epidemi', 'vir', 'microbi', 'bacteri', 'parasit', 'fisi', 'tecn', 'climat', 'sism', 'paleont',
    'arque', 'antrop', 'soci', 'polit', 'psicopat', 'neuropsic', 'music', 'en', 'ocean', 'zo', 'herpet', 'ornit', 'entom',
    'icti', 'mic', 'edaf', 'hidr', 'meteor', 'astr', 'cosm', 'te', 'fil', 'lexic', 'semi', 'graf'].flatMap((r) => [`${r}ólogo`, `${r}óloga`]),
  'infectología', 'kinesiología', 'fonoaudiología', 'traumatología', 'neumonología', 'flebología', 'mastología',
  'diabetología', 'hepatología', 'emergentología', 'neonatología', 'deportología', 'cosmetología', 'imagenología',
  'odontopediatría', 'cardiopediatría', 'psicopedagogía', 'kinesiológico', 'kinesiológica', 'fonoaudiológico',
  'fonoaudiológica', 'traumatológico', 'traumatológica', 'oncohematología', 'odontoestomatología',
  'médica', 'médicas', 'pediatra', 'fisiatra', 'psiquiatra', 'obstetra', 'cirujana', 'neurocirujano', 'neurocirujana',
  'anestesista', 'intensivista', 'terapista', 'alergista', 'genetista', 'hemoterapeuta', 'musicoterapeuta',
  'odontopediatra', 'ortodoncista', 'endodoncista', 'periodoncista', 'protesista', 'quiropráctico', 'quiropráctica',
  'acupunturista', 'osteópata', 'homeópata', 'flebotomista', 'extraccionista', 'instrumentador', 'instrumentadora',
  'paramédico', 'paramédica', 'kinesio', 'fono', 'psicopedagogo', 'psicopedagoga', 'puericultor', 'puericultora',
  'enfermero', 'enfermera', 'licenciado', 'licenciada', 'bioquímico', 'bioquímica', 'farmacéutico', 'farmacéutica',
  'nutricionista', 'podólogo', 'podóloga', 'esteticista', 'cosmiatra', 'dermatocosmiatra', 'tanatólogo', 'tanatóloga',
  'acompañante', 'cuidadora', 'cuidador', 'mucama', 'niñera', 'partera', 'doula', 'histotecnólogo', 'histotecnóloga',
  'técnica', 'tecnólogo', 'tecnóloga', 'residente', 'jefa', 'guardia', 'interconsultor', 'interconsultora',
];

const OFICIOS = [
  'matricero', 'parquista', 'durlero', 'colocador', 'colocadora', 'techista', 'remisero', 'remisera', 'fletero',
  'colectivero', 'colectivera', 'bachero', 'bachera', 'gasista', 'plomero', 'electricista', 'albañil', 'herrero',
  'cerrajero', 'tornero', 'soldador', 'fumigador', 'jardinero', 'pintor', 'vidriero', 'tapicero', 'chapista', 'gomero',
  'camionero', 'taxista', 'peluquera', 'peluquero', 'manicura', 'manicurista', 'masajista', 'barbero', 'barbera',
  'despachante', 'gestor', 'gestora', 'martillero', 'martillera', 'escribano', 'escribana', 'corredora', 'tasador',
  'tasadora', 'cuidacoches', 'trapito', 'cadete', 'cadeta', 'repartidor', 'repartidora', 'motoquero', 'mensajero',
  'chofer', 'choferes', 'cocinera', 'ayudante', 'pastelera', 'panadera', 'carnicera',
  'verdulera', 'almacenera', 'kiosquero', 'kiosquera', 'quiosquero', 'quiosquera', 'feriante', 'vendedora', 'cajera',
  'repositor', 'repositora', 'promotora', 'promotor', 'teleoperador', 'teleoperadora', 'recepcionista',
  'administrativa', 'administrativo', 'secretaria', 'maestranza', 'portera', 'encargada', 'sereno', 'serena', 'vigilador',
  'vigiladora', 'guardavidas', 'bañero', 'bañera', 'tallerista', 'capacitador', 'capacitadora', 'mentor', 'mentora', 'tutora', 'preceptor', 'preceptora', 'celador', 'celadora', 'bedel', 'docente', 'tesista',
  'maestrando', 'maestranda', 'doctorando', 'doctoranda', 'becario', 'becaria', 'investigadora', 'diseñadora',
  'programadora', 'desarrolladora', 'desarrollador', 'analista', 'maquetador',
  'maquetadora', 'editora', 'redactora', 'correctora', 'traductora',
  'intérprete', 'locutora', 'locutor', 'periodista', 'fotógrafa', 'camarógrafo', 'camarógrafa', 'productora',
  'tecnicatura', 'agrimensor', 'agrimensora', 'agrónomo', 'agrónoma', 'veterinaria', 'zootecnista', 'enóloga', 'enólogo',
  'contratista', 'subcontratista', 'monotributista', 'cuentapropista', 'emprendedor', 'emprendedora', 'pyme', 'pymes',
  'sindicalista', 'delegada', 'delegado', 'paritario', 'paritaria',
];

const CARGOS = [
  // Justicia, seguridad y Estado
  'camarista', 'prosecretario', 'prosecretaria', 'notificador', 'notificadora', 'ujier', 'escribiente', 'oficiala',
  'jueza', 'fiscala', 'defensora', 'mediadora', 'conciliadora', 'conciliador', 'perito', 'perita', 'calígrafo',
  'calígrafa', 'criminalista', 'sumariante', 'preventor', 'preventora', 'subcomisario', 'subcomisaria', 'comisaria',
  'suboficial', 'gendarme', 'prefecto', 'bombero', 'bombera', 'socorrista', 'camillero', 'camillera', 'interventora',
  'interventor', 'viceministro', 'viceministra', 'vicegobernador', 'vicegobernadora', 'viceintendente', 'viceintendenta',
  'intendenta', 'concejala', 'legisladora', 'diputada', 'senadora', 'ministra', 'subsecretario', 'subsecretaria',
  'síndico', 'síndica', 'fideicomisario', 'fideicomisaria', 'fiduciario', 'fiduciaria', 'liquidador', 'liquidadora',
  'apoderada', 'mandataria', 'procuradora', 'procurador', 'abogada', 'penalista', 'laboralista', 'civilista',
  'tributarista', 'previsionalista', 'familiarista', 'constitucionalista', 'administrativista', 'comercialista',
  'notaria', 'curadora', 'tutora', 'albacea', 'querellante', 'denunciante', 'imputada', 'imputado',
  // Empresa
  'gerenta', 'subgerente', 'subgerenta', 'vicepresidente', 'vicepresidenta', 'presidenta', 'directora', 'subdirector',
  'subdirectora', 'codirector', 'codirectora', 'cofundador', 'cofundadora', 'fundadora', 'socia', 'consultora',
  'auditora', 'auditor', 'tesorera', 'contadora', 'liquidadora', 'supervisora',
  'coordinadora', 'responsable', 'líder', 'referente', 'asesora', 'ejecutiva', 'reclutadora', 'reclutador', 'selectora', 'pasante', // Educación
  'decana', 'vicedecano', 'vicedecana', 'rectora', 'vicerrector', 'vicerrectora', 'adjunta', 'titular', 'emérita',
  'jubilada', 'pensionada', 'profesora', 'maestra', 'directiva', 'inspectora', 'regente', 'vicedirector', 'vicedirectora',
];

// En inglés o siglas: van tal cual, con su plural a mano.
const INGLES = [
  'sommelier', 'sommeliers', 'barista', 'baristas', 'bartender', 'bartenders', 'telemarketer', 'telemarketers', 'coach',
  'coaches', 'coaching', 'tester', 'testers', 'devops', 'sysadmin', 'community', 'influencer', 'influencers', 'youtuber',
  'youtubers', 'streamer', 'streamers', 'troll', 'trolls', 'controller', 'compliance', 'payroll', 'key', 'account', 'manager', 'managers',
  'founder', 'founders', 'cofounder', 'headhunter', 'headhunters', 'trainee',
  'trainees', 'junior', 'juniors', 'semisenior', 'senior', 'seniors', 'durlock', 'freelance', 'freelancer', 'freelancers',
];

// Plural regular: vocal → +s; consonante → +es; sin repetir los que ya terminan en s.
export function plurales(words: readonly string[]): string[] {
  const out: string[] = [];
  for (const w of words) {
    out.push(w);
    if (/[sx]$/.test(w) || /\s/.test(w)) continue;
    if (/[aeiouáéó]$/.test(w)) out.push(`${w}s`);
    else if (/[lrnd]$/.test(w) && !/[áéíóú]/.test(w.slice(-3))) out.push(`${w}es`);
  }
  return out;
}

export const PROFESIONES = [...plurales([...new Set([...MEDICINA, ...OFICIOS, ...CARGOS])]), ...INGLES];
