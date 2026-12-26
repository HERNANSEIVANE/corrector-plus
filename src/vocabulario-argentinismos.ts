// Voces de tres repertorios de argentinismos que pasó Hernán (diciembre de 2026): los «Argentinismos aprobados por la
// Comisión Habla de los argentinos», «Más palabras que se usan en la Argentina» y las que cita el estudio preliminar del
// Diccionario del habla de los argentinos. Solo las que el corrector marcaba. Quedaron afuera las que taparían un error
// común: ver scripts/vocabulario/LEEME.md.

// Terminan en -o y van con femenino y plurales.
const CON_FEMENINO = (
  'abastero abuchonado acomedido acullicado afrocaribeño amarronado amojosado anabolizado aporteñado argento arrecifeño bahiano ' +
  'bailantero bardero bartolero basquetbolístico bicicletero bienudo buenudo cacerolero cachuzo cafetero calingastino canábico ' +
  'cancelatorio casereño caucetero ceresino chacado chamigo chichipío chileciteño chiquiciento chocolatinero chongo chúcaro ' +
  'churo chuschudo cipayo cipoleño clownesco concubino contracturado coprofílico crinudo criterioso cruzdelejeño cuartetero ' +
  'decimoprimero decimosegundo desprejuiciado diatópico disquero distorsivo envenado escenoplástico esquifuso facho familiero ' +
  'faulero filodramático fisurado fortinero franquero frentero furciero garrapiñero garufero gatillero glamoroso godoicruceño ' +
  'godoycruceño guadaloso guampudo humahuaqueño inconsulto indexatorio ituzaingueño jachallero libreño lisérgico lungo lunfardo ' +
  'mamero mamerto maquero marmolero marquero matrero mercedeño mercedino mercosureño merquero metalero mistongo misho mudancero ' +
  'murguero nordestino nostalgioso ñato ochentoso oliváceo orejano otario palpaleño picho pichicatero pichicho pirulinero ' +
  'poligriyo prensero pronturiado puneño quichiciento ranero rantifuso sanatero sanguchero sesentoso setentoso shalaco surero ' +
  'taficeño tafinisto tarefero tasudo taximetrero tetudo tinogasteño tirifilo tomero turfístico urofílico ututo velezano ' +
  'ventudo violero virósico yungüeño zonzo chiriguano pejerto ' +
  'arrachado bagualero coriáceo magnetotérmico plumudo semiduro texturado'
).split(' ');

// Llevan plural.
const CON_PLURAL = (
  'abajera acampante achura aerocarril aerosilla agnelotti agnolotti aguatero aguaviva alerzal alevino alhajera alhajero ' +
  'amancay ampalagua anchoíta antidóping añatuyense apoyabrazo argentinista arito armoniquista arrejón arrorró atelier atorradero ' +
  'bacán bacanaje bachicha bacota bagual baguala bagueta baguette bailanta bataclana bataraz batifondo beberaje ' +
  'belgranense bellvillense berretada biaba bicicletería bifera blableta bochín bolanchao boleadora bongó bongosero borcego ' +
  'borderó bornera borratina boxer brasuca bretel bufarrón bulín burundanga buyón cabarulo cabarute cabaret cablecarril ' +
  'cachafaz cacharpa cacharpaya cacona caderona caderón caferata cafiolo cafúa caipiriña caipiroska calamarete caldén calefón ' +
  'camalote cameo canfinflero canil capeletti caracú caravaneo carcamán carrovelista cartonero castinera catinga ' +
  'catrasca catrera catso catzo cazote cebil ceibal cepaje ceresita chacinado chajá chatarreo chaucha chauchón chauchona ' +
  'chavense chaya cheronca chiche chichi chilicote chilote chimango chimaza chimento chiqué chirete chiripá chirolita chizito ' +
  'chocla choma chop chopp choppera chorrillero chotada chupín clarkista clorindense clown coaxil cobani coblán codeguín ' +
  'cojinova colihue coligüe comodorense cookie copetín corderoy cornalito cortadera cortinero costeleta cotonete cover crayón ' +
  'crencha cuadrera cuartetazo cuatrifecta cucumelo cuereada cuereo cuiqui cuñataí cuore curuyú decil depre derecera deroense ' +
  'derpa deschave despiplume digitopunturista dock dorima dragoneante drink drogón drogona echarpe efeté ensenadense entradera ' +
  'esbornia escalandrún escolaso escruchante escrushante escruche escrucho espejaime espiante esputsa esputza esquenún exclusor ' +
  'exclusora fabriquera fachatosta facilista facilismo fairway falopa faltador faltadora fana fanguyo farabute farsátira faul ' +
  'feeling feite festejante feta fiacún fiacuna fierrazo fifí filetto fiolo flipper franquiciante franquiciador frapera ' +
  'fratacho frentazo fresnel fresquete fueye fugazza fugazzetta furcio gamulán gangolina garcha garche gargantera garompa ' +
  'garufa gatienzo gatopardismo gatuso gatuzo gavión gilastrún gilazo gilún giluna gomazo gomía gomón gotán grampa grampón ' +
  'grappa grasitud griseta guaranguería guardafaro guardiamarina guitarreada gurrumín hijaputez hippie hippón hippona ' +
  'histeriqueada histeriqueo huinca internismo invernizio jab jagüel japi jeep jeepón jeringoso jeringozo jermu jeropa jetra ' +
  'jonca juarense judiciable jumper kelper kosovar lachiguana lambeculo lambedero lambeta lamedero lantana lechiguana ' +
  'leudante locólogo locóloga locreada logrero lonyi lonyipietro lucarda lunfardismo lustrín machona malote maneador maní ' +
  'marcosjuarense marroco marulo mashorca mataco matina matungo mayorengo mayoreo medibacha melólogo menefreguista ' +
  'menega meneguina mersada meterete metereta micromini miraje mistol moplo morcilleo moreirista morrongo moscato motoguadaña ' +
  'motorman mozzarella mujaidín multímetro muslera musolino nariguetazo negligé nochero noni nulípara ñacurutú ñandubay ' +
  'ñoquera ñoqui ocote ovoidal pacará panchería paneo pangaré panqueque papirusa paponia papusa parejero partusa ' +
  'partuza pasatista passing pastafrola pastela pastenaca patovica paty pedalera pelente pelotudeo pepé pequebú percanta perejila petisero ' +
  'picazo pichicata pickle picle piercing pillpinto pilpinto pinamarense pincelazo pinceleta pipeta pirapitá pirpinto pirulín ' +
  'pitucón pitulín playboy pochola poliorama polvaderal polvorita pool preventista pringlense provoleta provoletera provolone ' +
  'púazo pucha pullman punga punguista puntinazo putanesca quebrachal queco quibebe quinoto raconto ranada rante ranún rasguido ' +
  'rasta rastafari rastrojero raviolada raviolón rayadura reprise rinraje rioba riograndense riotercerense rispidez ' +
  'rocho roller rotisería ruralismo sabayón sachacabra saltense sambayón samilante sanata sanlorencista sanmartinense sapecado sapecador ' +
  'saraca savorín secanza semillería server servatana setentismo shusheta sinoca sinvergüenzada skater socotroco sopapa ' +
  'sopresata sopresatta sorongo sorpasso sorrentino sorullo sucucho sufragante sulky suncho sunnita supermercadista suri ' +
  'tabeada tabeador taekwondista tagliatelle tallarinada tanguería tanza tarteleta tatetí tatuador tatuadora taura taxiflet ' +
  'teatrista tembetá tergopor tilinguería titeo tocomocho torti tortillera totín tractorazo trebejo triciclón turf ' +
  'tutifruti tweeter ututu vacipán vanitory varietal venadense verense vibrato videocasetera vigilanteada vinería vinoteca ' +
  'vizcacheral wasabi woofer yaguané yanacona yanaconazgo yeguarizo yerete yurumí yuyal zarigüeya zinguería ' +
  'abrojal acullicador acullicadora balaca ballottage basquetbol bordeadora caballada campeonazo camperón capeleti chafalote chilco ' +
  'chiquitaje chuncho claque corola crampón crayola cronopio cubanismo dopante escopolamina faso fiestón fonocaptor patineta ' +
  'patriada pebre piretro polera pretal resero ruidazo sachagusano tolueno uruguayismo vestuarista viduño ' +
  'vinal vizcachera zorrino'
).split(' ');

// Una sola forma.
const INVARIABLES = (
  'box barwoman pagadiós recordman recordmen recordwoman recordwomen mail mails joggin abatatado acrocel aerobismo amaretti añamembuí apoyabrazos bandoneón barrealfombras biyuya bolainas bootear buscapolos buscarroña ' +
  'caguyí caradurismo carpir carpía carpiendo carpieron carpido carpió carrovelismo catch cervelat changüí charque chupines ' +
  'cocoliche coprofilia crescendo cualunque deciles digitopuntura dorapa dóping dribbling embrocantes encopresis engrupe ' +
  'engrupido engrupida engrupidos engrupidas engrupieron engrupió engrupir escasani espeyetis fair fané fanguses fenómena ' +
  'fenómenas fettuccini franchising fucking full garpo grandota grandotas gratarola guardafaros guatiada happening joggins ' +
  'lamber lambe lambía lambido lambiendo lambió lavaparabrisas limpiavidrios menefreguismo montgomery moreirismo náilon noroccidental normatización ' +
  'nyc papardelle papifútbol pasatismo passu percal pipicucú pipón pipona pipones pisciultura play portasenos portavalores ' +
  'prissé puloil puntín quilombificar rafting rastrón rompebolas rompepelotas salmonicultura sambar sambando sorry tarola tobara tujes turucuto ' +
  'chuñar guascha malasangre portapañales vejámenes urofilia usamico vesre virulana vyq ñaupa'
).split(' ');

// Verbos -ar regulares: los conjuga palabras-ar.ts.
export const VERBOS_ARGENTINISMOS = (
  'abacanar achurar acovachar acriollar acullicar amuchar argentinizar atorrantear atorrar balaquear banear bartolear ' +
  'bicicletear bootear candidatear caravanear cargosear casoriar contracturar crepar cuerear cuernear desglasar ' +
  'embrocar empilchar emprolijar frentear empomar enchastrar entongar estrilar estrolar fajinar farandulizar fasear faulear fisurar ' +
  'flashar forrear fratachar funcar furciar garchar garetear gatillar guanaquear guitarrear histeriquear jabear junar lookear ' +
  'morcillear panear pesebrear pichicatear pilchar prepear prepotear profugar punguear quilombificar ramear redomonear reprisar ' +
  'sanatear sapecar tabear tanguear trular vigilantear'
).split(' ');

const plural = (w: string): string =>
  /[aeiouáéó]$/.test(w) ? `${w}s`
  : /[íú]$/.test(w) && !EXTRANJERAS.has(w) ? `${w}es`
  : w.endsWith('z') ? `${w.slice(0, -1)}ces`
  : /[áéíóú]n$/.test(w) ? `${w.slice(0, -2)}${w.at(-2)!.normalize('NFD')[0]}nes`
  : /(?:[dlnr]|ay)$/.test(w) && !EXTRANJERAS.has(w) ? `${w}es`
  : `${w}s`;
// Formas que saldrían de conjugar o de pasar al femenino y que son, casi siempre, otra palabra mal escrita:
// «amucho» (a mucho), «crepo» (creo), «estrilo» (estilo), «funque» (aunque), «juna» (junta), «mamera» (manera).
export const CHOCAN = new Set('amucho amucha crepo estrilo funque juna junan junas juno junes junen mamera mameras'.split(' '));

// Voces que sueltas taparían un error común («telo» por «te lo», «aceto» por «acepto», «crosta» por «costra»):
// valen solo con la palabra que las acompaña.
const CON_FRASE: Array<{ word: RegExp; before?: RegExp; after?: RegExp }> = [
  { word: /^telo$/i, before: /(?:^|[^\p{L}])(?:un|el|al|del|este|ese|aquel|otro|mi|tu|su|algún|ningún|cualquier)\s+$/iu },
  { word: /^telos$/i, before: /(?:^|[^\p{L}])(?:unos|los|estos|esos|otros|de|en|a)\s+$/iu },
  { word: /^aceto$/i, after: /^\s+balsámico/iu },
  { word: /^crosta$/i, before: /(?:^|[^\p{L}])(?:un|el|este|ese|muy|re|más|tan|qué)\s+$/iu },
  { word: /^pari$/i, after: /^\s+pass?u(?!\p{L})/iu },
  // «Bs.As.», «Bs. As.»: Buenos Aires.
  { word: /^bs$/i, after: /^\. ?as\./i },
  { word: /^as$/i, before: /(?:^|[^\p{L}])bs\. ?$/iu, after: /^\./ },
  { word: /^pasu$/i, before: /(?:^|[^\p{L}])pari\s+$/iu },
];
export const enSuFrase = (word: string, before: string, after: string): boolean =>
  CON_FRASE.some((c) => c.word.test(word) && (!c.before || c.before.test(before)) && (!c.after || c.after.test(after)));

// Vienen de otra lengua y hacen el plural solo con -s («boxers», «covers»), y dos de uso fijo: «fifís», «tatetís».
const EXTRANJERAS = new Set('antidóping atelier boxer cover fairway clown fifí tatetí feeling flipper fresnel jumper kelper passing piercing pool pullman roller server skater tweeter woofer turf'.split(' '));

export const ARGENTINISMOS = [
  ...CON_FEMENINO.flatMap((w) => [w, `${w}s`, `${w.slice(0, -1)}a`, `${w.slice(0, -1)}as`]),
  ...CON_PLURAL.flatMap((w) => [w, plural(w)]),
  ...INVARIABLES,
].filter((w) => !CHOCAN.has(w));
