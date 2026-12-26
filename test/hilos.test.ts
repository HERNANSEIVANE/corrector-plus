// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { buildThread, collectThread, isHeading, readPost, statusOf, threadText, type Post } from '../src/hilos';
import { parts, summarize } from '../src/resumen';
import { translateLong } from '../src/textos';

const tweet = (id: number, user: string, text: string, extra = '') =>
  `<div data-testid="cellInnerDiv"><article data-testid="tweet"><div data-testid="User-Name"><a role="link" href="/${user}"><span>${user.toUpperCase()}</span></a><a role="link" href="/${user}"><span>@${user}</span></a><a role="link" href="/${user}/status/${id}"><time>1h</time></a></div><div data-testid="tweetText">${text}</div>${extra}</article></div>`;
const ad = '<div data-testid="cellInnerDiv"><article data-testid="tweet"><div data-testid="User-Name"><a href="/marca">Marca</a></div><div data-testid="tweetText">Comprá ya</div></article></div>';
const p = (id: string, user: string): Post => ({ id, user, name: user, text: `t${id}` });

beforeEach(() => {
  document.body.innerHTML = '';
  window.scrollTo = () => {};
  window.scrollBy = () => {};
});

describe('hilos de X: leer las publicaciones', () => {
  it('una publicación editada (con otro número) se encuentra por su autor; si no es de él, no', async () => {
    document.body.innerHTML = tweet(9, 'autor', 'Editado') + tweet(10, 'otra', 'Hola');
    const o = { replies: true, step: 1, ms: 200 };
    expect((await collectThread(document, '8', { ...o, user: 'Autor' }))?.author[0]!.text).toBe('Editado');
    expect(await collectThread(document, '8', { ...o, user: 'nadie' })).toBeNull();
  });

  it('reconoce el link de una publicación', () => {
    expect(statusOf('https://x.com/bcherny/status/2135821781680509089?s=20')).toEqual({ id: '2135821781680509089', url: 'https://x.com/bcherny/status/2135821781680509089' });
    expect(statusOf('https://twitter.com/a/status/12/photo/1')?.id).toBe('12');
    expect(statusOf('https://x.com/home')).toBeNull();
    expect(statusOf('https://otro.com/a/status/12')).toBeNull();
    expect(statusOf('')).toBeNull();
  });

  it('lee texto con emojis y saltos, la cita y la descripción de la imagen; la publicidad no', () => {
    const quote = '<div role="link"><div data-testid="User-Name"><span>@otra</span></div><div data-testid="tweetText">lo citado</div></div><div data-testid="tweetPhoto"><img alt="Un gráfico"></div><div data-testid="tweetPhoto"><img alt="Imagen"></div>';
    document.body.innerHTML = tweet(1, 'ana', 'Hola <img alt="🚀">\n<span>mundo</span>', quote) + ad;
    const [a, b] = [...document.querySelectorAll('article')];
    expect(readPost(a!)).toEqual({ id: '1', user: 'ana', name: 'ANA', text: 'Hola 🚀\nmundo\nCita a @otra: «lo citado»\n[Imagen: Un gráfico]' });
    expect(readPost(b!)).toBeNull();
  });

  it('el hilo es lo seguido del autor; lo que contesta más abajo son respuestas', () => {
    const t = buildThread([p('1', 'otro'), p('2', 'ana'), p('3', 'Ana'), p('4', 'beto'), p('5', 'ana')], '3')!;
    expect([t.before, t.author, t.replies].map((l) => l.map((x) => x.id))).toEqual([['1'], ['2', '3'], ['4', '5']]);
    expect(buildThread([p('1', 'a')], '9')).toBeNull();
    expect(threadText(t, 'https://x.com/ana/status/3', false)).toBe('Hilo de @ana\n\nhttps://x.com/ana/status/3\n\n1/2 · @ana\n\nt2\n\n2/2 · @Ana\n\nt3');
    expect(threadText(t, 'https://x.com/ana/status/3', true)).toContain('Publicación anterior\n\n@otro\n\nt1');
    expect(threadText(t, 'https://x.com/ana/status/3', true)).toContain('Respuestas (2)\n\n@beto\n\nt4\n\n@ana\n\nt5');
  });

  it('junta el hilo, abre «Mostrar más» en su lugar y no toma las recomendaciones', async () => {
    document.body.innerHTML = tweet(1, 'ana', 'uno') + '<div data-testid="cellInnerDiv"><button>Mostrar más</button></div>' + tweet(3, 'beto', 'tres') + '<div data-testid="cellInnerDiv"><h2>Descubrir más</h2></div>' + tweet(9, 'zoe', 'nueve');
    const b = document.querySelector('button')!;
    b.addEventListener('click', () => (b.parentElement!.outerHTML = tweet(2, 'ana', 'dos')));
    const t = (await collectThread(document, '1', { replies: true, step: 1 }))!;
    expect([t.author, t.replies].map((l) => l.map((x) => x.id))).toEqual([['1', '2'], ['3']]);
    expect(t.partial).toBe(false);
  });

  it('se puede detener y avisa que es una parte; si la publicación no está, no inventa nada', async () => {
    document.body.innerHTML = tweet(1, 'ana', 'uno');
    let n = 0;
    expect((await collectThread(document, '1', { replies: true, step: 1, stopped: () => ++n > 2 }))!.partial).toBe(true);
    expect(await collectThread(document, '7', { replies: true, step: 1, ms: 50 })).toBeNull();
  });
});

describe('hilos de X: traducir y resumir', () => {
  it('traduce solo lo escrito: deja quién escribe y lo que ya está en español', async () => {
    const g = {
      Translator: { availability: async () => 'available' as const, create: async (o: { sourceLanguage: string }) => ({ translate: async (t: string) => `${o.sourceLanguage}[${t}]`, destroy() {} }) },
      LanguageDetector: { availability: async () => 'available' as const, create: async () => ({ detect: async (t: string) => [{ detectedLanguage: /hola/i.test(t) ? 'es' : /olá/i.test(t) ? 'pt' : 'en', confidence: 0.9 }], destroy() {} }) },
    };
    const text = 'Hilo de @ana\n\nhttps://x.com/ana/status/1\n\n@ana\n\nHello\n\nRespuestas (2)\n\n@beto\n\nHola\n\n@caio\n\nOlá';
    const res = await translateLong(text, { from: 'en', to: 'es', g, keep: isHeading, mixed: true });
    expect(res).toMatchObject({ ok: true, text: text.replace('Hello', 'en[Hello]').replace('Olá', 'pt[Olá]') });
  });

  const ai = (answers: object[]) => {
    const asked: string[] = [];
    const systems: string[] = [];
    return {
      asked, systems,
      LanguageModel: {
        availability: async () => 'available' as const,
        create: async (o?: object) => {
          systems.push((o as { initialPrompts: Array<{ content: string }> }).initialPrompts[0]!.content);
          return { prompt: async (t: string) => (asked.push(t), JSON.stringify(answers[Math.min(asked.length, answers.length) - 1])), destroy() {} };
        },
      },
    };
  };

  it('resume en el idioma pedido; sin respuestas en el texto no muestra esa parte', async () => {
    const g = ai([{ resumen: 'Va.', puntos: ['uno', '- dos'], respuestas: 'inventado' }]);
    expect(await summarize(g, 'Hilo de @ana\n\n@ana\n\nHello', { lang: 'es', length: 'breve' })).toEqual({ ok: true, value: 'Va.\n\nPuntos principales:\n• uno\n• dos' });
    expect(g.systems[0]).toContain('español rioplatense');
    const h = ai([{ resumen: 'Va.', puntos: [], respuestas: 'Lo apoyan.' }]);
    expect(await summarize(h, 'Hilo de @ana\n\n@ana\n\nHello\n\nRespuestas (1)\n\n@b\n\nyes', { lang: 'es', length: 'breve' })).toEqual({ ok: true, value: 'Va.\n\nQué dicen las respuestas:\nLo apoyan.' });
  });

  it('un texto largo va por partes y termina en un solo resumen', async () => {
    const text = Array.from({ length: 30 }, (_, i) => `Párrafo ${i} ${'palabra '.repeat(50)}`).join('\n\n');
    expect(parts(text).every((x) => x.length <= 6100)).toBe(true);
    const g = ai([{ resumen: 'A', puntos: [], respuestas: '' }]);
    const seen: string[] = [];
    const res = await summarize(g, text, { lang: 'en', length: 'breve', onProgress: (a, b) => seen.push(`${a}/${b}`) });
    expect(res).toEqual({ ok: true, value: 'A' });
    expect(g.asked).toHaveLength(parts(text).length + 1);
    expect(seen.at(-1)).toBe(`${g.asked.length}/${g.asked.length}`);
  });
});
