# Navaja Suiza

<img src="icons/icono-128.png" width="64" alt="">

Extensión de Chrome que bloquea anuncios, corrige ortografía, gramática y estilo mientras escribís (español rioplatense con voseo, inglés de Estados Unidos y portugués de Brasil), traduce y reescribe con la IA integrada de Chrome, y pega plantillas de mensajes que se completan solas con los datos de cada contacto.
La corrección y la IA corren en tu computadora: lo que escribís no se envía a ningún servidor.

**Instalar:** [Chrome Web Store](https://chromewebstore.google.com/detail/elkhkkfhmncenfjodkmlkbgkglmioflk)

![versión 1.3.12](https://img.shields.io/badge/versión-1.3.12-2563eb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F9A03F?logo=pnpm&logoColor=white)
![esbuild](https://img.shields.io/badge/esbuild-FFCF00?logo=esbuild&logoColor=black)
![licencia MIT](https://img.shields.io/badge/licencia-MIT-22c55e)

Nació como fork de [Correctorcillo](https://github.com/Fierillo/correctorcillo) (el corrector base) y suma bloqueador de anuncios, traductor, parafraseo, plantillas de mensajes, copia en Google Drive y ayuda con capturas.

## Lo nuevo de Navaja Suiza

- **Bloqueador de anuncios**: bloquea la publicidad y, si querés, el seguimiento, los botones de redes sociales, los avisos de cookies, los pedidos de notificaciones y otras distracciones. Con sitios permitidos, «Bloquear este elemento» con clic derecho, filtros propios y contador en el ícono. Usa las listas [EasyList](https://easylist.to/), EasyList Spanish, EasyPrivacy y las de Fanboy (© sus autores, licencia GPL v3 o CC BY-SA 3.0), que vienen con la extensión en `filtros/` y se rearman con `pnpm filtros`.
- **Traductor** entre español, inglés y portugués con la IA de Chrome: texto pegado, un link o un documento (por ejemplo, un PDF). Detecta el idioma, invierte con un clic, copia o exporta a PDF. También con clic derecho → «Traducir con Navaja Suiza».
- **Parafrasear** textos largos, links o archivos eligiendo el tono, con exportación a PDF. Clic derecho → «Parafrasear con Navaja Suiza».
- **Plantillas de mensajes** en carpetas, con un botón para pegarlas en los sitios que elijas (LinkedIn, WhatsApp Web, Gmail):
  - Variables del contacto abierto (`{{nombre}}`, `{{empresa}}`, `{{cargo}}`…), `{{saludo}}` según la hora y palabra de respaldo cuando falta el dato.
  - Los datos corregidos de un contacto quedan guardados para la próxima.
  - Fechas automáticas (`{{fecha +3 hábiles}}`) con feriados de Argentina y de otros países.
  - **Mis datos**: título, cargo, empresa, teléfono, email, web y `{{mi firma}}`.
  - Contactos de Google (opcional, una o varias cuentas) para completar nombre, cargo y empresa.
  - Importar y exportar plantillas.
- **Copia en Google Drive** (opcional): al entrar con Google, palabras, ajustes y plantillas se guardan en la carpeta privada de la app en tu Drive. Entre dos compus se fusionan (suma lo agregado y respeta lo borrado). También se puede guardar una copia en archivo.
- **Ayuda** con capturas, accesible desde todas las pantallas.
- **Mejoras al corrector**:
  - «Agregar al diccionario», «Ignorar acá» y «Desactivar esta regla» desde la tarjeta y desde el panel del contador.
  - Nivel de corrección estricto o suave; mayúscula al empezar texto o párrafo.
  - Verbos con pronombres pegados, diminutivos (grupito, cafecito) y palabras con dos letras mal («viticimizarse» → «victimizarse»).
  - Nombres y apellidos argentinos con tilde (Hernán, Sánchez), profesiones y cargos en femenino y plural, abreviaturas (uds., Sr., Lic.) y siglas comunes.
  - Tilde en sustantivos tipo «es medica» → «médica», «el numero» → «número».
  - Lo aprendido por contexto se puede buscar, editar y borrar.

## Cómo va el corrector

- **Ortografía** con diccionario `es_AR` y voseo (`tenés`, `mirá`). Las sugerencias se ordenan por frecuencia en el corpus argentino («ahi» → «ahí», «ah»; nada de «phi»).
- **Idiomas**: Español (Rioplatense), el completo; Inglés (Estados Unidos) o Portugués (Brasil) con Hunspell en WebAssembly más espacios, puntuación, palabra repetida y mayúscula.
- **Dos idiomas a la vez**: español o portugués + inglés. Corrige en el idioma principal y no marca las palabras en inglés («el meeting del deadline»).
- **Gramática y estilo** al estilo LanguageTool (`src/reglas.ts`): más de 50 reglas con explicación, por ejemplo «haber si» → «a ver si», «e echo» → «he hecho», «habían muchas» → «había», dequeísmo y queísmo, tildes diacríticas, «de el» → «del», palabras juntas («aveces»), espacios y puntuación, y redundancias («subir arriba»).
- **Redacción completa con IA**: cada oración pasa por la IA integrada de Chrome (Gemini Nano, en tu compu) para ver palabras que faltan o sobran y concordancia («Esa fue primer computadora» → «mi primer»; «la reunión fue muy productivo» → «productiva»). Solo se marcan cambios chicos y con palabras que existen; si la IA reescribe de más, no se muestra nada (`src/redaccion.ts`).
- **Contexto** por pares de palabras (`contexto.bin.gz`): «que pazo con» → «pasó».
- **Aperturas ¿ y ¡** (`aperturas.tsv.gz`): si una pregunta o exclamación cierra sin abrir.
- **Comas** (`comas.tsv.gz`): solo las casi seguras («Es caro pero vale» → «Es caro, pero vale»).
- **Sinónimos** con doble clic, agrupados por sentido y adaptados a plural y femenino («lindas» → «bonitas»). Tesauro de LibreOffice, local.
- **Reescribir con IA**: al seleccionar una frase, «✎ Reescribir» la propone más formal, más natural o más clara. Nunca muestra palabras inventadas: cada versión pasa por el corrector y, si trae palabras que no existen, se vuelve a pedir prohibiéndolas. Usa la IA integrada de Chrome 138 o más nuevo (Gemini Nano), en tu compu.
- **Diccionario personal** con buscador y páginas de a 10: agregar, editar y borrar (de a una o varias). Acepta solos el plural y el femenino.
- **Aprendizaje local**: prioriza los typos que corregís seguido y suma tus pares de palabras al contexto. Todo se puede exportar e importar.

En la página, mientras escribís:

- Subrayado rojo (ortografía), punteado ámbar (gramática, contexto, coma o signo) y punteado azul (estilo).
- **Clic sobre lo subrayado** (o clic derecho): tarjeta con la categoría, la explicación y las correcciones a un clic.
- **Contador** en la esquina del campo; al hacer clic, panel con todos los problemas y sus acciones.
- Anda también donde el sitio apaga el corrector del navegador (`spellcheck="false"`), dentro de Shadow DOM y en iframes de editores; no corrige editores de código.

## Cómo revisa un texto

```mermaid
flowchart LR
  A[Página] -->|check / suggest| B[background]
  B -->|tus palabras y lo aprendido| C[offscreen]
  C --> D[Motor]
  D --> E[Ortografía]
  D --> F[Contexto]
  D --> G["¿ / ¡"]
  D --> H[Comas]
  D --> R[Reglas de gramática]
  H --> A
  R --> A
```

El diccionario y los tres modelos se cargan una vez en `offscreen`. El `background` les suma tu diccionario personal y lo aprendido en tu navegador.

## Cómo aprende (en tu navegador)

```mermaid
flowchart TB
  A[Elegís una corrección de typo] --> B[Esa opción pasa al frente]
  C[Escribís frases válidas] --> D[Tus pares se suman al modelo de contexto]
  E[«No marcar acá» o una corrección de contexto] --> F[Se guarda ese par]
  B --> G[Exportar / importar incluye todo]
  D --> G
  F --> G
```

Los modelos base (`contexto`, `aperturas`, `comas`) vienen fijos con la extensión. Lo que cambia es lo que se guarda en tu navegador (y en tu Drive, si entraste con Google).

## Instalación desde el código

```sh
pnpm install
pnpm build
```

1. Abrí `chrome://extensions`.
2. Activá el modo desarrollador.
3. Cargá la carpeta `dist/` como extensión sin empaquetar.

## Desarrollo

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

### Reentrenar modelos (opcional)

Los modelos de aperturas y comas se regeneran offline con los `*-sentences.txt` de Leipzig (`https://downloads.wortschatz-leipzig.de/corpora/<nombre>.tar.gz`):

```sh
pnpm model:aperturas model/aperturas.tsv.gz <corpus>-sentences.txt...
pnpm model:comas model/comas.tsv.gz spa_news_2024_1M-sentences.txt
```

Las comas se entrenan solo con `spa_news_2024_1M` (los corpus web puntúan más laxo). `contexto.bin.gz` ya viene empaquetado.

## Licencia

Código bajo licencia [MIT](LICENSE).

- `dict/`:
  - `es_AR`: diccionario del proyecto COES, GPL-2 (ver `dict/LICENSE`).
  - `en_US`: SCOWL / wordlist.aspell.net, vía `dictionary-en` (ver `dict/LICENSE-en_US`).
  - `pt_BR`: proyecto VERO de LibreOffice, LGPL-3 o MPL-2 (ver `dict/LICENSE-pt_BR`).
- Motor de inglés y portugués: [hunspell-asm](https://github.com/kwonoj/hunspell-asm) (MIT) sobre Hunspell (MPL/LGPL/GPL).
- `icons/`: ícono propio (navaja roja con las herramientas abiertas y una tilde), `icono.svg` es la fuente.
- `model/`: armados con corpus de Leipzig (CC BY).
  - `contexto.bin.gz`: bigramas de contexto.
  - `aperturas.tsv.gz`: dónde abre el ¿ o ¡, y abreviaturas (desde `spa-ar_web_2016_1M`, `spa-uy_web_2016_1M` y `spa_news_2024_1M`).
  - `comas.tsv.gz`: dónde falta o sobra una coma (desde `spa_news_2024_1M`).
  - `sinonimos.tsv.gz`: tesauro OpenThesaurus en español de LibreOffice, LGPL 2.1 (ver `model/LICENSE-sinonimos.txt`); se regenera con `pnpm model:sinonimos model/sinonimos.tsv.gz th_es_v2.dat`.
- Lector de texto de imágenes: [tesseract.js](https://github.com/naptha/tesseract.js) y su núcleo (Apache-2.0), con los datos de inglés y español de Tesseract (Apache-2.0; paquetes `@tesseract.js-data`, MIT).
