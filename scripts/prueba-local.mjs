// Arma la copia de prueba local («Corrector Plus (prueba)») desde dist/.
// Lleva su propia clave fija (scripts/prueba-local.key): así tiene siempre el mismo ID
// (klacmblenghbdapbhgchmkjgnopffgjh), convive con la versión de la tienda y puede entrar con Google
// (ese ID está autorizado en el mismo cliente OAuth): las dos sincronizan por la misma copia en Drive.
// Uso: pnpm prueba  →  en chrome://extensions, «Cargar descomprimida» (la primera vez) o recargar.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname;
const out = process.argv[2] ?? 'C:/Users/Hernan/Corrector Plus - prueba local';
rmSync(out, { recursive: true, force: true });
cpSync(join(here, '../dist'), out, { recursive: true });
const file = join(out, 'manifest.json');
const m = JSON.parse(readFileSync(file, 'utf8'));
m.key = readFileSync(join(here, 'prueba-local.key'), 'utf8').trim();
m.name = 'Corrector Plus (prueba)';
writeFileSync(file, JSON.stringify(m, null, 2));
console.log(`Copia de prueba ${m.version} en ${out}`);
