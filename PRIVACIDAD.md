# Política de privacidad de Navaja Suiza

Última actualización: 13 de diciembre de 2026 (versión 1.3)

Navaja Suiza es una extensión para navegador que bloquea anuncios y corrige la ortografía, la gramática y el estilo de lo que escribís en las páginas web.

## Qué datos usa

- **El texto que escribís en los campos de las páginas.** La extensión lo lee para buscar errores y mostrar sugerencias. Todo se procesa en tu computadora, dentro del navegador: el texto no se envía a ningún servidor, no se guarda y no se comparte con nadie.
- **Tus preferencias.** El idioma elegido, las palabras de tu diccionario personal y las reglas que desactivaste se guardan en el almacenamiento local de la extensión (`chrome.storage.local`), en tu computadora. No salen de ahí, salvo que vos mismo uses «Exportar» para bajarlas a un archivo.

## Bloqueador de anuncios

El bloqueador decide qué bloquear y qué ocultar dentro de tu navegador, con listas de filtros que vienen incluidas en la extensión (EasyList, EasyList Spanish, EasyPrivacy y las listas de Fanboy). No registra qué sitios visitás ni qué se bloqueó, y no manda nada a ningún servidor. Los sitios que permitís y los filtros que agregás se guardan en el almacenamiento local de la extensión y, si entraste con Google, en tu copia de Drive.

## Reescritura con IA

La función «Reescribir» usa la inteligencia artificial integrada de Chrome (Gemini Nano), que corre en tu computadora. El texto que elegís reescribir no sale del navegador. La primera vez, Chrome descarga ese modelo desde los servidores de Google; esa descarga la hace el navegador y no incluye nada de lo que escribiste.

## Traducir y parafrasear

La traducción y el parafraseo de textos largos usan la IA integrada de Chrome (Translator API, detector de idioma y Gemini Nano), que corre en tu computadora: el texto no sale del navegador. Como con «Reescribir», la primera vez Chrome descarga los modelos de idioma desde Google, sin nada de lo que escribiste.

Si pegás un link, la extensión te pide permiso para ese sitio y baja la página directamente desde ese sitio, igual que si la abrieras, para sacarle el texto. No guarda la página ni la manda a ningún otro lado. Ese permiso lo podés quitar cuando quieras desde la configuración de extensiones del navegador.

Los archivos que abrís (PDF, Word, TXT y otros) se leen dentro del navegador y no se suben a ningún lado. «Exportar a PDF» arma el PDF en tu computadora y lo guarda en tu carpeta de Descargas.

El menú del clic derecho («Traducir / Parafrasear con Navaja Suiza») solo pasa el texto seleccionado, o la dirección del link o de la página, a esa misma pantalla de la extensión.

## Plantillas

Las plantillas de mensajes, sus carpetas, tus datos («mi nombre») y cuántas veces usaste cada plantilla se guardan en el almacenamiento local de la extensión, en tu computadora. Si entraste con Google, también se copian a tu propio Google Drive (ver «Cuenta de Google»).

Cuando abrís el panel de plantillas en un campo, la extensión lee de esa misma página el nombre, el cargo y la empresa de la persona a la que le estás escribiendo (por ejemplo, del perfil de LinkedIn, del destinatario en Gmail o del nombre del chat en WhatsApp), solo para completar la plantilla. Esos datos no se guardan ni se envían a ningún lado.

## Cuenta de Google (opcional)

Si elegís «Entrar con Google», la extensión usa el inicio de sesión de Google y pide permiso para:

- **Ver tu email** (para saber con qué cuenta entraste).
- **Guardar una copia en tu Google Drive**, en la carpeta privada de la aplicación (`appDataFolder`): un archivo `corrector-plus.json` con tu diccionario, lo aprendido, tus ajustes, tus plantillas, los feriados que marcaste y la lista de cuentas de contactos conectadas. Esa carpeta solo la ve esta extensión; no tiene acceso al resto de tus archivos de Drive. Sirve para tener tus datos en cualquier computadora donde entres con la misma cuenta.
- **Leer tus contactos de Google** (solo lectura), de una o varias cuentas que conectás vos. Se guardan nombre, cargo, empresa, emails y teléfonos en el almacenamiento local de la extensión, y solo se usan para completar las plantillas. La extensión nunca cambia ni borra nada en tus contactos.

Todo eso va directo entre tu navegador y Google: no pasa por ningún servidor nuestro ni de terceros. El texto que escribís en las páginas no se envía. Podés salir cuando quieras («Salir» en Opciones), quitar una cuenta de contactos desde Plantillas, y revocar el acceso en https://myaccount.google.com/permissions.

El uso de la información recibida de las APIs de Google cumple la [Política de datos de usuario de los servicios de API de Google](https://developers.google.com/terms/api-services-user-data-policy), incluidos los requisitos de uso limitado.

## Lo que la extensión no hace

- No envía lo que escribís a servidores propios ni de terceros. Las únicas conexiones que hace son bajar la página de un link que vos pegaste, con tu permiso, y, si entraste con Google, la copia en tu Drive y la lectura de tus contactos.
- No usa analíticas, cookies ni rastreadores.
- No vende ni transfiere datos a terceros.
- No usa los datos para publicidad, para evaluar créditos ni para ningún fin ajeno a corregir el texto.

## Permisos

- **Acceso a las páginas que visitás:** para detectar los campos de texto y subrayar los errores mientras escribís, y para ocultar los espacios de publicidad.
- **declarativeNetRequest:** para bloquear los pedidos de publicidad y de seguimiento según las listas de filtros, y para que Ollama (Qwen local) acepte los pedidos de la extensión.
- **storage:** para guardar tus preferencias y tu diccionario en tu computadora.
- **offscreen:** para cargar los diccionarios y los modelos de corrección en segundo plano, sin trabar la página.
- **contextMenus:** para las opciones «Traducir», «Parafrasear», «Bloquear este elemento» y «No bloquear anuncios en este sitio» del clic derecho.
- **identity:** para «Entrar con Google» y conectar cuentas de contactos.
- **alarms:** para hacer la copia en Drive y actualizar los contactos cada tanto, sin que tengas que hacer nada.
- **unlimitedStorage:** para guardar contactos de varias cuentas sin quedarse sin lugar.
- **Acceso a googleapis.com:** solo para tu copia en Drive y tus contactos.
- **Acceso a date.nager.at:** para bajar los feriados de otros países que elegís en Plantillas. Solo se pide el país y el año; no se manda nada tuyo.
- **Acceso opcional a sitios:** se pide sitio por sitio, solo cuando pegás un link, para leer esa página.

## Contacto

Consultas sobre esta política: hernan.seivane@gmail.com
