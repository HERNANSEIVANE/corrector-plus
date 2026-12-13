import { describe, expect, it } from 'vitest';
import { compile, hostChain, parseFilter, selectorKey, selectorsFor } from '../src/filtros';

const red = (f: string) => {
  const p = parseFilter(f).find((x) => x.kind === 'red');
  if (p?.kind !== 'red') throw new Error(`no es de red: ${f}`);
  return p;
};
const kinds = (f: string) => parseFilter(f).map((p) => (p.kind === 'nada' ? p.why : p.kind));

describe('filtros de red', () => {
  it('«||sitio^» queda como dominio para agrupar', () => {
    const p = red('||ads.example.com^');
    expect(p.domain).toBe('ads.example.com');
    expect(p.rule.action.type).toBe('block');
    expect(p.rule.condition.urlFilter).toBeUndefined();
  });
  it('opciones: terceros, tipos y sitios', () => {
    const c = red('/banner/*$third-party,script,image,domain=a.com|~b.a.com').rule.condition;
    expect(c).toEqual({ urlFilter: '/banner/', domainType: 'thirdParty', resourceTypes: ['script', 'image'], initiatorDomains: ['a.com'], excludedInitiatorDomains: ['b.a.com'] });
  });
  it('tipos negados: no toca la página principal', () => {
    expect(red('||x.com/ads$~image').rule.condition.excludedResourceTypes).toEqual(['image', 'main_frame']);
  });
  it('excepciones', () => {
    expect(red('@@||x.com/ads.js$script').rule.action.type).toBe('allow');
    const doc = parseFilter('@@||diario.com^$document');
    expect(doc.map((p) => p.kind)).toEqual(['sin-ocultar', 'red']);
    expect(red('@@||diario.com^$document').rule).toEqual({ priority: 1, action: { type: 'allowAllRequests' }, condition: { requestDomains: ['diario.com'], resourceTypes: ['main_frame', 'sub_frame'] } });
    expect(parseFilter('@@||diario.com^$generichide')).toEqual([{ kind: 'sin-ocultar', domain: 'diario.com', generic: true }]);
  });
  it('expresiones regulares: solo las que Chrome acepta', () => {
    expect(red('/^https?:\\/\\/[a-z]{8}\\.com\\/ad/$script').rule.condition.regexFilter).toBe('^https?:\\/\\/[a-z]{8}\\.com\\/ad');
    expect(kinds('/ads(?=x)/')).toEqual(['no-soportado']);
  });
  it('lo que no se puede convertir se saltea', () => {
    expect(kinds('! comentario')).toEqual(['comentario']);
    expect(kinds('[Adblock Plus 2.0]')).toEqual(['comentario']);
    expect(kinds('||x.com^$popup')).toEqual(['no-soportado']);
    expect(kinds('||x.com^$rewrite=abp-resource:blank-js')).toEqual(['no-soportado']);
    expect(kinds('ad')).toEqual(['invalido']);
    expect(kinds('||x.com/añuncio')).toEqual(['no-soportado']);
  });
});

describe('filtros para ocultar', () => {
  it('generales, por sitio y excepciones', () => {
    expect(parseFilter('##.ad-banner')).toEqual([{ kind: 'ocultar', selector: '.ad-banner', domains: [], except: [], exception: false }]);
    expect(parseFilter('a.com,~b.a.com###caja')).toEqual([{ kind: 'ocultar', selector: '#caja', domains: ['a.com'], except: ['b.a.com'], exception: false }]);
    expect(parseFilter('a.com#@#.ad-banner')[0]).toMatchObject({ exception: true, domains: ['a.com'] });
    expect(parseFilter('amazon.*##.maple')[0]).toMatchObject({ domains: ['amazon.*'] });
  });
  it(':-abp-has pasa a :has; lo que no es CSS se saltea', () => {
    expect(parseFilter('a.com#?#div:-abp-has(> .x)')[0]).toMatchObject({ selector: 'div:has(> .x)' });
    expect(kinds('a.com#?#div:-abp-contains(Publicidad)')).toEqual(['no-soportado']);
    expect(kinds('a.com#$#abort-on-property-read x')).toEqual(['no-soportado']);
    expect(kinds('a.com##.x {height: 0 !important}')).toEqual(['invalido']);
  });
  it('clave de un selector', () => {
    expect(selectorKey('.ad-banner > img')).toBe('.ad-banner');
    expect(selectorKey('#caja')).toBe('#caja');
    expect(selectorKey('div[id^="ad"]')).toBe('*');
    expect(selectorKey('.a, .b')).toBe('*');
  });
});

describe('compile', () => {
  const c = compile(['||a.com^', '||b.com^', '||c.com^$third-party', '/ads/track/*', '/ads/track/*', '##.ad', '###top-ad', '##a[href^="http://ad."]', 'x.com##.propio', 'y.com#@#.ad', '~z.com##.salvo', '@@||libre.com^$elemhide', '! nada', '||q.com^$popup']);
  it('agrupa los dominios con las mismas condiciones y no repite', () => {
    expect(c.rules).toEqual([
      { id: 1, priority: 1, action: { type: 'block' }, condition: { requestDomains: ['a.com', 'b.com'] } },
      { id: 2, priority: 1, action: { type: 'block' }, condition: { domainType: 'thirdParty', requestDomains: ['c.com'] } },
      { id: 3, priority: 1, action: { type: 'block' }, condition: { urlFilter: '/ads/track/' } },
    ]);
    expect(c.skipped).toBe(1);
  });
  it('selectores por sitio', () => {
    const all = ['+', '*', '.ad', '#top-ad', '.salvo'];
    expect(selectorsFor('otro.com', c.cosmetic, all).sort()).toEqual(['#top-ad', '.ad', '.salvo', 'a[href^="http://ad."]']);
    expect(selectorsFor('www.x.com', c.cosmetic, ['+'])).toEqual(['.propio']);
    expect(selectorsFor('sub.y.com', c.cosmetic, all)).not.toContain('.ad');
    expect(selectorsFor('z.com', c.cosmetic, all)).not.toContain('.salvo');
    expect(selectorsFor('libre.com', c.cosmetic, all)).toEqual([]);
    expect(selectorsFor('otro.com', c.cosmetic, ['.ad'])).toEqual(['.ad']);
  });
  it('formas de nombrar un sitio', () => {
    expect(hostChain('www.amazon.com.ar')).toEqual(['amazon.com.ar', 'com.ar', 'amazon.*', 'amazon.com.*', 'com.*']);
  });
});
