# Listas de filtros

Archivos generados con `pnpm filtros` (ver `scripts/filtros-cli.ts`): no se editan a mano.

- `<lista>.json`: reglas de red para Chrome (declarativeNetRequest).
- `<lista>.cos.json`: selectores para ocultar partes de las páginas.
- `listas.json`: de qué listas salió cada una y con qué fecha.

Salen de estas listas públicas, © de sus autores, bajo licencia GPL v3 o Creative Commons BY-SA 3.0
(https://easylist.to/pages/licence.html):

- EasyList y EasyList Spanish — https://easylist.to/
- EasyPrivacy — https://easylist.to/
- EasyList Cookie List, Fanboy's Social Blocking List, Fanboy's Notifications Blocking List y
  Fanboy's Annoyance List — https://easylist.to/ y https://www.fanboy.co.nz/

No se convierten: los filtros de ventanas emergentes (`$popup`), los que reescriben pedidos
(`$rewrite`, `$csp`), los que ocultan según el texto (`:-abp-contains`, `:has-text`) y las
expresiones que Chrome no acepta.
