// Palabras que faltaban y aparecen en Clarín, La Nación y El Economista (2.100 notas de octubre a diciembre de 2026):
// las que el corrector marcaba, clasificadas una por una con su contexto. Lo dudoso quedó afuera.
// Para sumar palabras sueltas, usar palabras-ar.ts.

export const COMUNES_DIARIOS = (
  'absolutización absurdamente acápite acelerante acesulfame acrilamida actigrafía adicionalidad aeroplantas ' +
  'aflatoxina agenciero agéntica agénticas agéntico agénticos agnaticias alberdiano alberdianos alcanzapelotas ' +
  'aleatorización alisante alisio almacenador alostática ameloblastina amenities amiloide amiodarona angioplastía ' +
  'antearco antimileísmo antimileísta antinatalismo antrópicas anualizado apocalipsis aportante archiconocido ' +
  'arcosaurios asincrónica aspartamo asquenazí atencional aterrorizante atigrado audiocuentos audiolibro audios ' +
  'auspiciante autopartismo aversivos axelismo axelista ayudín bacha bacteriemia bahameña bahameñas bahameño ' +
  'bahameños balinesas bancarizados banquineros barrionuevismo beguinas beisbolística bichectomía blanquísima ' +
  'bolillero bolilleros bolsonarista bonares bostera bostero bosteros bovarismo bowling bróker bucaneras ' +
  'bukelización bullrichista bullrichistas cambiaformas camperización camperizado canibalización canoísta cañadones ' +
  'cañistas cápita capocómico capocómicos caraqueñas carbonatos carboxamidas carcinógeno cardiomiopatía ' +
  'cardiotorácicas cargoso cartelización cartelizaciones cateos cedear cedears cegetistas celebratoria centollón ' +
  'certiorari cervecita chabroliano chamanismo chinchillón chinchillones chiquilín chiquísimo chocolatadas chomba ' +
  'chongueo churrasquera ciberpunk ciclamatos ciclogénesis cinológica circadiana civilizatorios cleptocracia ' +
  'cochería cohetería comparabilidad condicen condicionalidades condigan confianzudo confrontativa confrontativo ' +
  'confrontativos conscripción consignataria conspiracionistas controversial convectivas copago cordillerano ' +
  'córdobas corticosteroides cortinados cortoplacista cosechón craneoencefálicos creta criptoadictos cromatográfica ' +
  'cronobiología cuasi cuatrimoto cubresuelos cucheta cuestionadores cumpleañera cuotaparte dalái decimosegundo ' +
  'decimotercer denisovano denisovanos derivadora dermocosmética desalarización desbrozadoras desindustrializador ' +
  'desindustrializadora dislipemia disquería distopías distorsivo distorsivos distribucionismo dolarizador ' +
  'dominancia echeq ecólogo edadismo edadistas emiratí emisivo emocionalidad empática empáticas empático empáticos ' +
  'empleocidio empoderador empresarialidad encefalopatía endoscopía endourología endulzante endulzantes enrutadores ' +
  'enrutamiento ensambladora epicentral epigenéticos equivocadísima ergocalciferol escenógrafa escorpiano ' +
  'escritural especiada especiadas especista espiralización estadual estaduales estevia estigmatizante ' +
  'estructurantes etilenglicol evapotranspiración exitazo externación externalidades extractiva extractivista ' +
  'extractivos extrazona faltazo familiera farmacoterapia farmacovigilancia fasón fibroglandular fibrón ' +
  'fidedignamente fierrero fintechs fitosanitarias flexores florería fonoabsorbentes fotomulta fotoperíodos ' +
  'fotorreportero fraccionadora fuertísimo gasífera gasíferas gasífero gasíferos genómica genómicas genómico ' +
  'genómicos gigapíxel gigatoneladas gírgolas globalista gradualidad grahamiana gramaje gramnegativa grelina ' +
  'guachada hackeos hadal hectocotilización hectocótilo heliofanía hemocomponentes heptacampeón heptacampeonato ' +
  'hermanísima hidrocarburífero hidrocarburíferos hidrocoloide hidrocoloides hidrogel hidrometeorológico ' +
  'hidrometeorológicos hiperfagia hiperpotasemia hispanovenezolanos histéresis homofilia hutí identificatoria ' +
  'identificatorios idiosincrático impactador impaga imprevisibilidad inadmisibilidad inasequibilidad ' +
  'incondicionalidad incriminatorias inevitabilidad infantilización infantilizantes inflador insulínica insulínicas ' +
  'insulínico insulínicos interesantísima interín inviabilizando irresuelto japonización jasídica jazzística ' +
  'jovencísimo karinismo kármica kármicas kármico kármicos kicillofismo kuka largoplacista láseres lecap lecaps led ' +
  'lempiras leptina libremercadismo licenciatarias licenciatarios licuefactor lifting ligamentaria limpiapipas ' +
  'lindísima linguini liqui lobista machimbre macrófagos madridismo maelström magmáticamente magmatismo mancomunión ' +
  'mandatorias maracuyá maratónica maratónicas maratónico maratónicos marcapáginas marcario marginalismo ' +
  'marginalista masismo matérica matéricas matérico matéricos matrioskas maxilofacial melaleuca memotest meningioma ' +
  'meningiomas mensualizado mensualizados mesera metaanálisis metalmecánicos metastásico metilación metilmercurio ' +
  'microsuba mileísmo mileístas millennials minigolf miocardiopatía mitigante mizrajíes modernísimas monetariamente ' +
  'monocasco monodroga monómico morfométricos musculoesqueléticos muzza muzzarella narcoquímicos narcoterrorismo ' +
  'neurocientífico neurodesarrollo neurodivergente neuroeconomía niacinamida nominalidad notarización obrantes ' +
  'ojazos omnicanal ortésica osmolaridad outsider overoles ovitrampas palafítica palafíticas palafítico palafíticos ' +
  'pandilleras papamóvil papamóviles parapolicial parquizada parteaguas patentabilidad patineta pavimentadoras pax ' +
  'pecán peceto pelazo pembrolizumab pentobarbital percentil permisionarias petroestado picaña pickleball pilates ' +
  'piluso pingüinera pingüineras piolín piroclásticas piroclásticos pizzera pizzero pizzeros planimetría platota ' +
  'polialcoholes poliducto polioles polista poroteo porrista prebendarios predictoras premier prescriptivo ' +
  'presencialidad prestacional prestanombres problemón procesistas prociclicidad proeuropeo progenocida proiraní ' +
  'proisraelí propalestinas propelente prostatectomía proteomas proteómica proyectual psicogerontóloga pterigoides ' +
  'pubalgia pulverizadora punibilidad puntocom quetzales quíntuple radiativa radiativo radiocarbono radiofármacos ' +
  'ratán redoblona reeleccionista remís renminbi rentadora repartija repitencia resarcitorios respondientes ' +
  'reticulada reticulados revitalizante rispideces robótico robóticos rodenticidas rohinyá rosiglitazona rosista ' +
  'rugbier rusohablante ruteo sacudón salames sedum sépanlo septoria serológica sextete sexualizadas sexualizados ' +
  'sherpa shocks significancia silobolsas sinefrina singapurense singapurenses sinucleína skatepark sketch ' +
  'soberanista sobretasa sobreviniente sociopolítica sónica sónicas sónico sónicos sorrentinos sponsoreo stablecoin ' +
  'stablecoins stevia subducción sucralosa sucroalcoholera superavitario superávits supremacista suroccidental ' +
  'suroriente tarotista tarotistas telgopor tembladeral tendencial tendenciales tendinopatía ternada terópodos ' +
  'testeos ticketera tironeos tomacorriente tormentón tosquera tosqueras tradicionalísimo transfuguismo ' +
  'transmisibilidad transmitancia traslacional triatlones triazoles trilateral trillonarios trumpismo turbidez ' +
  'turbocompresoras túrquica túrquicas túrquico túrquicos tutús tzotziles uberización ultraalto unilateralismo ' +
  'unipolar uramaki urotecnología uzbeca validadoras validadores veintipocos venalidad verticalista videomensaje ' +
  'violentísimo virológica vlogs vocalía vocalías webinario xilitol yacutinga yuan yuanes yuzu zafra zapatismo ' +
  'zimbabuense'
).split(' ');

// Nombres propios, empresas y lugares: solo con esta grafía.
export const PROPIOS_DIARIOS = (
  'Medicare Alice Jordan Robinson Cole ' +
  'Abaldo Abeledo Abraldes Adcap Adelman Adepa Adhikari ADRs Aguilares Ahli Akliouche Alfio Alibaba Alsea Alumni ' +
  'ALyC Alysa Ambrossi AmCham Ameal Amigorena Amodei Amy Analytica Anhalt Ann Anselmino Antetokounmpo António ' +
  'Antonito Anunoby Anya Anyelo Argencon Ariano Arijón Arístegui Arkana Arlene Arruabarrena Artime Artola Arvid ' +
  'Asansol Ascari Aschenbrenner Asfura AtlasIntel Atreides Aufiero Auguadra Avdija Avelluto Azevedo Baduel Banfi ' +
  'Barça Bárcenas Batchelor Beagle Beal Bearman Bears Beaulieu Bedminster Belelli Bemberg Ben Benín Bereciartua ' +
  'Bertino Bertulazzi Bessent Betano Betular Billings Blackman Bladex Blazers Bob Bocconi Boekle Bolocco Bombardier ' +
  'Bonar Borinsky Bornoroni Bosanek Bostrom Bounou Bourgeois Braford Brajan Brampton Brentwood Brickell Brockman ' +
  'Brookings Broyad Brunson Buccaneers Buffon Bulls Bunnings Burnham Buterin Byung Caguaripano Cahn Callum Cambiaso ' +
  'Campaz Camusso Capello Caprarulo Caraguatatuba Carrère Casabé Castagnola Castiglioni Cavanagh Cavanaugh Cavs ' +
  'Ceará CEDEARs Celdrán Cencosud Cestari Chabrol Chalamet Champaign ChangoMás Chani Chano Chañares Charpentier ' +
  'Charvay Cherrier Chiefs Chihade Chishti Choique Chubin Chul Cinzia Cippec Clingan Collina Colosimo Confini ' +
  'Copetti Cornyn Cossío Cotswolds Coudet Cristosal Cuattromo Cubalex Cushman Daer Dalla Danstar Dargan Darline ' +
  'Decathlon DeepMind DeepSeek Delphos Dembélé Demis Derisi Desio Dessein Dilley Dobson Dolfina Dolphins Domenicali ' +
  'Donalds Donnarumma Dőry Dreizzen Driussi Durand Dyke EcoGo Econviews Éder Édouard Eintracht Emilie Enacom Eni ' +
  'Enner Episeyo Equinor Espriella Evercore Eximbank Facimex Fahd Fantix Fateh Faurie FCIs Fedorchak Fiadone ' +
  'Fielder Figal Figo Filiberti Fitoussi Fittipaldi Flávio Fleetwood FMyA Fonplata Fotobaires FotoBaires ' +
  'Francischiello François Fraomeni Frydman Furlong Gabbana Gadi Gakuin Galleri Galperin Gariano Gasly Gatto Gedeón ' +
  'Geely Generali Genta Georges Gerd Gianpiero Giardelli Giay Gisel Gissi Globant Godts Goerling Golar Goliat ' +
  'Gondwana Gontran Goppel Goyal Grateau Gravier Gravina Graviotto Greenville Gruda Grynspan Guchea Guddu Guilino ' +
  'Guitarricadelafuente Gürtel Guta Guy GWh Hadjar Haines Hakeem Hargitay Hassabis Hennepin Highsmith Hilli Himiob ' +
  'Høsflot Hotesur Hülkenberg Hüller Hyperion Ilariê Incode Indaiá Instacart Invecq Iñárritu Iraeta Isack Isaiah ' +
  'Itaipú Itamaraty Jabari Jadson Jaecoo Jalfin Jamieson Jaminton Javis Jay Jeffries Jen Jharkhand Jiecai Jilly Jim ' +
  'Joe Joliet Jon Jordyn Jorginho Kagan Kaitlan Kaizen Kaja Kallas Kalshi Kansai Kardian Kaseya Kast Kazak Ken ' +
  'Ketanji Khanna Kholood Kingsville Kirsty Kirszenbaum Kishan Klæbo Knéset KnowledgePanel Koenig Koleos Kompany ' +
  'Kopa Köpcke Kospi Kwansei Kwid Lacy LaGuardia Laken Lambiase Landau Lantia Laprovittola Lausana LeBlanc Leitner ' +
  'Lew LexTax Liang Lillard Lin Lindblad Liuzzi Liz Locatelli Loflin Loomis Lope Lule Lustig Lutnick Mac Maceió ' +
  'Macfarlane Magalhães Maghnes Mahiques Makai Malaspina Malibú Maliki Malki Malte Malvacio Mamdani Mángano Mansour ' +
  'Marabastad Maragogi Marchiori Marcone Marek Marinucci Mariska Markwayne Marull Marylin Masatoshi Mastantuono ' +
  'Maverick Mavericks Mazembe McDonough Megaspeed Melconian Menescaldi Mercuria Merz Metsola Miljevic Mindlin ' +
  'Mineápolis Minì Misiorowski Mohsen Molano Monsalvo Monteoliva Morrissey Mosteiro Motsepe Muad Mulder Mullin ' +
  'Munger Muzaffar MWh Nakamoto Nakis Naperville Naples Nasry Nejamkis Nicolini Nicolle Noem Nogués Novaresio ' +
  'Novaya Nubank Nusseibeh Oihana Oldelval Omaña Omoda ONs Oppenheim Ormuz Osberg Ossoff Ousmane Pagotto Palladium ' +
  'Pangea Paramacay Parisini Paulin Paulón Pawel Pawlikowski Payton Pep Philipp Pichai Pichana Pier Pierluigi ' +
  'Pietaro Pisani Piyush Placente Planout Platini Pollicita Polymarket Ponziani Pranav Preki Presti Prestianni ' +
  'Pretti Prevost Pritzker ProPymes Puenzo Quian Quora Radonjic Ragnar Raiola Raízen Rajesh Ranger Rappallini ' +
  'Rasmus Ravier ReachLink Reami Reddy ReNaRe RePET Rex Rezaei Ricardes Riney Rob Rochet Rockets Rockford ' +
  'Rockhopper Roomix Rosatti Rosenkrantz Roy Saeed Salvatrucha Sam Sanae Sandisk Satoshi Schweblin Schweizer Seix ' +
  'Seng Senna Sequera Siegmund Sigaut Sigman SINTyS Sir Skubal Slavko Sonderling Spagnuolo Spanberger Spangenberg ' +
  'Spartz Speranza Spoelstra Springer Spurs Stimson Stokes Stornelli Stubb Sundar Sunnyvale Suns Suvendu Szmetan ' +
  'Tae Tagliaferri Takaichi Talampaya Talentum Tarik Tarver Tattersall Teck Tecpetrol Ted TelePASE Tenaris ' +
  'Tenenbaum Terrance Tether Tettamanti Thanos Theranos Thibaut Thiel Thurik Tibor Tim Timothée Tinayre Tiscornia ' +
  'Tobin Tom Toperngpong TourProdEnter Toviggino Transclor Transfermarkt Trípano Trossero TuEntrada Tukan Turki TWh ' +
  'Ubatuba Ueno Uniway Uthmeier Vallese Valtteri Varsavsky Varsky Velconet Vercel Verdão Viagogo Villalta Vincenti ' +
  'Vincic Vipul Vischi Vitalik Vizzotti Vladímir Vlassich Volnovich Wakanda Wakefield Warsh WealthCreate Wegovy Wei ' +
  'Weiner Welspun Werning Weschler Whitecaps Wyndham Xuxa Yarza Yashin Yasmine Yassine Yonkers Zakharova Zambade ' +
  'Zanin Zelenskiy Zhong Zimmer Zinny Zohran Zufriategui'
).split(' ');

export const SIGLAS_DIARIOS = (
  'AARP ABS ACLU ADAS ADEPA ADR AFC AHA AIEPA AP APTRA ARTI ASPCA AUE AUF AUSA AWD BDO BEV BHP BMJ BNSF BTU BYMA ' +
  'CAI CAMS CBC CCTV CD CFA CFPB CIG CPTPP CREU CRJ CSU CUD DCT DDM DEG DENV DFC DHHS DHS DOI DT ECMWF EE EFF EFSA ' +
  'EFTA EIA EIP EMAE EPDS EPH ESF ETH EXIM EXL FADA FAL FCC FGS FID FLNG FOB GDN GEICO GMA GMP GPM IADT IARC ICEA ' +
  'ICL IEB IIEP INPI IOL IRS IRSA ITCRM JFK JMC JPL KFF LCG LCM LFP LLA LNG LOTBA MCC MIA MIT MSCI NBER NFT NHL ' +
  'OCDH ODSA OMPI OPM PCT PHX PJ PLOS PNAS PP PPI PSJ PTI PUAM REM RIIR RIMI RONI RSNA RTS RWD SAC SAG SAOT SAP SBC ' +
  'SBS SICIM SIDE SMP SQP SRV SSRN SVU TAI TAMAR TGS TIR TLC TPG TRACIT UCEMA UCLA UKMTO US USDT USEM UTDT UTOI UU ' +
  'VAR VMOS VPU WCD WCET WLTP XRG'
).split(' ');
