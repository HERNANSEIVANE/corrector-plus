// Arma las listas de filtros que vienen con la extensión: baja las listas públicas (EasyList y familia),
// las convierte y deja en filtros/ las reglas de red (<id>.json), los selectores (<id>.cos.json) y el
// detalle de cada lista (listas.json). Uso: pnpm filtros  (con --cache usa lo ya bajado).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { compile } from '../src/filtros';

const CACHE = 'node_modules/.cache/filtros';
const OUT = 'filtros';
const LISTAS: Array<{ id: string; fuentes: Array<[string, string]>; menos?: string[] }> = [
  { id: 'anuncios', fuentes: [['EasyList', 'https://easylist.to/easylist/easylist.txt'], ['EasyList Spanish', 'https://easylist-downloads.adblockplus.org/easylistspanish.txt']] },
  { id: 'seguimiento', fuentes: [['EasyPrivacy', 'https://easylist.to/easylist/easyprivacy.txt']] },
  { id: 'cookies', fuentes: [['EasyList Cookie List', 'https://secure.fanboy.co.nz/fanboy-cookiemonster.txt']] },
  { id: 'redes', fuentes: [["Fanboy's Social Blocking List", 'https://easylist.to/easylist/fanboy-social.txt']] },
  { id: 'notificaciones', fuentes: [["Fanboy's Notifications Blocking List", 'https://easylist-downloads.adblockplus.org/fanboy-notifications.txt']] },
  // La lista de molestias trae adentro las de cookies, redes y notificaciones: acá va solo el resto.
  { id: 'distracciones', fuentes: [["Fanboy's Annoyance List", 'https://secure.fanboy.co.nz/fanboy-annoyance.txt']], menos: ['cookies', 'redes', 'notificaciones'] },
];

const useCache = process.argv.includes('--cache');
mkdirSync(CACHE, { recursive: true });
mkdirSync(OUT, { recursive: true });

async function bajar(url: string): Promise<string> {
  const file = `${CACHE}/${url.split('/').pop()!}`;
  if (useCache && existsSync(file)) return readFileSync(file, 'utf8');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const text = await res.text();
  if (!text.startsWith('[Adblock')) throw new Error(`${url}: no es una lista de filtros`);
  writeFileSync(file, text);
  return text;
}

const lineas = new Map<string, string[]>();
const detalle: Array<Record<string, unknown>> = [];
for (const l of LISTAS) {
  const fuentes: Array<Record<string, string>> = [];
  let all: string[] = [];
  for (const [nombre, url] of l.fuentes) {
    const text = await bajar(url);
    const head = text.slice(0, 2000);
    const fecha = /^! Last modified: (.+)$/m.exec(head)?.[1] ?? /^! Updated: (.+)$/m.exec(head)?.[1] ?? '';
    const licencia = /^! Licen[cs]e: (.+)$/m.exec(head)?.[1] ?? '';
    fuentes.push({ nombre, url, fecha, licencia });
    all = all.concat(text.split(/\r?\n/));
  }
  lineas.set(l.id, all);
  const quitar = new Set((l.menos ?? []).flatMap((id) => lineas.get(id) ?? []));
  const c = compile(all.filter((x) => !quitar.has(x)));
  writeFileSync(`${OUT}/${l.id}.json`, JSON.stringify(c.rules));
  writeFileSync(`${OUT}/${l.id}.cos.json`, JSON.stringify(c.cosmetic));
  const ocultar = Object.values(c.cosmetic.g).reduce((n, v) => n + v.length, 0) + new Set(Object.values(c.cosmetic.s).flat()).size;
  const regex = c.rules.filter((r) => r.condition.regexFilter).length;
  detalle.push({ id: l.id, fuentes, reglas: c.rules.length, regex, ocultar, salteados: c.skipped });
  console.log(`${l.id}: ${c.rules.length} reglas de red (${regex} con expresión), ${ocultar} selectores, ${c.skipped} filtros sin convertir`);
}
writeFileSync(`${OUT}/listas.json`, JSON.stringify({ armado: new Date().toISOString().slice(0, 10), listas: detalle }, null, 1));
