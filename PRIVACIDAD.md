# Política de privacidad de Corrector Plus

Última actualización: 4 de diciembre de 2026 (versión 1.2)

Corrector Plus es una extensión para navegador que corrige la ortografía, la gramática y el estilo de lo que escribís en las páginas web.

## Qué datos usa

- **El texto que escribís en los campos de las páginas.** La extensión lo lee para buscar errores y mostrar sugerencias. Todo se procesa en tu computadora, dentro del navegador: el texto no se envía a ningún servidor, no se guarda y no se comparte con nadie.
- **Tus preferencias.** El idioma elegido, las palabras de tu diccionario personal y las reglas que desactivaste se guardan en el almacenamiento local de la extensión (`chrome.storage.local`), en tu computadora. No salen de ahí, salvo que vos mismo uses «Exportar» para bajarlas a un archivo.

## Reescritura con IA

La función «Reescribir» usa la inteligencia artificial integrada de Chrome (Gemini Nano), que corre en tu computadora. El texto que elegís reescribir no sale del navegador. La primera vez, Chrome descarga ese modelo desde los servidores de Google; esa descarga la hace el navegador y no incluye nada de lo que escribiste.

## Traducir y parafrasear

La traducción y el parafraseo de textos largos usan la IA integrada de Chrome (Translator API, detector de idioma y Gemini Nano), que corre en tu computadora: el texto no sale del navegador. Como con «Reescribir», la primera vez Chrome descarga los modelos de idioma desde Google, sin nada de lo que escribiste.

Si pegás un link, la extensión te pide permiso para ese sitio y baja la página directamente desde ese sitio, igual que si la abrieras, para sacarle el texto. No guarda la página ni la manda a ningún otro lado. Ese permiso lo podés quitar cuando quieras desde la configuración de extensiones del navegador.

Los archivos que abrís (PDF, Word, TXT y otros) se leen dentro del navegador y no se suben a ningún lado. «Exportar a PDF» arma el PDF en tu computadora y lo guarda en tu carpeta de Descargas.

El menú del clic derecho («Traducir / Parafrasear con Corrector Plus») solo pasa el texto seleccionado, o la dirección del link o de la página, a esa misma pantalla de la extensión.

## Plantillas

Las plantillas de mensajes, sus carpetas, tus datos («mi nombre») y cuántas veces usaste cada plantilla se guardan en el almacenamiento local de la extensión, en tu computadora. No salen de ahí, salvo que uses «Exportar».

Cuando abrís el panel de plantillas en un campo, la extensión lee de esa misma página el nombre, el cargo y la empresa de la persona a la que le estás escribiendo (por ejemplo, del perfil de LinkedIn, del destinatario en Gmail o del nombre del chat en WhatsApp), solo para completar la plantilla. Esos datos no se guardan ni se envían a ningún lado.

Si importás tus contactos de Google (un archivo CSV que exportás vos desde contacts.google.com), se guardan en el almacenamiento local de la extensión, en tu computadora, y solo se usan para completar esos datos en las plantillas. No se envían a ningún lado y los podés borrar cuando quieras desde la página de Plantillas.

## Lo que la extensión no hace

- No envía lo que escribís a servidores propios ni de terceros. La única conexión que hace es bajar la página de un link que vos pegaste, con tu permiso.
- No usa analíticas, cookies ni rastreadores.
- No vende ni transfiere datos a terceros.
- No usa los datos para publicidad, para evaluar créditos ni para ningún fin ajeno a corregir el texto.

## Permisos

- **Acceso a las páginas que visitás:** para detectar los campos de texto y subrayar los errores mientras escribís.
- **storage:** para guardar tus preferencias y tu diccionario en tu computadora.
- **offscreen:** para cargar los diccionarios y los modelos de corrección en segundo plano, sin trabar la página.
- **contextMenus:** para las opciones «Traducir» y «Parafrasear» del clic derecho.
- **Acceso opcional a sitios:** se pide sitio por sitio, solo cuando pegás un link, para leer esa página.

## Contacto

Consultas sobre esta política: hernan.seivane@gmail.com
