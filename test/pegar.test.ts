// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { startTools } from '../src/herramientas';
import { pasteSection, type ToolRequest } from '../src/pegar';

const LINK = 'https://x.com/bcherny/status/2135821781680509089?s=20';
const URL_X = 'https://x.com/bcherny/status/2135821781680509089';
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const box = (id: string) => $(id).closest('label')!;
const set = (id: string, value: string) => {
  const el = $<HTMLInputElement>(id);
  el.value = value;
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input'));
};
const settle = () => new Promise((r) => setTimeout(r, 20));
beforeEach(() => document.body.replaceChildren());

describe('pegar en la configuración', () => {
  const setup = (granted = true) => {
    const open = vi.fn(async (_r: ToolRequest) => {});
    const grant = vi.fn(async () => granted);
    document.body.append(pasteSection(document, { open, grant }));
    return { open, grant };
  };

  it('con el link de un hilo aparecen sus opciones y se mandan elegidas, sin pedir permiso', async () => {
    const { open, grant } = setup();
    expect(box('#pegar-hilo').hidden).toBe(true);
    set('#pegar-texto', LINK);
    expect(box('#pegar-hilo').hidden).toBe(false);
    set('#pegar-modo', 'resumir');
    expect(box('#pegar-largo').hidden).toBe(false);
    set('#pegar-hilo', 'respuestas');
    set('#pegar-largo', 'detallado');
    $('#pegar-aplicar').click();
    await settle();
    expect(grant).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledWith({ texto: LINK, modo: 'resumir', opciones: { hilo: 'respuestas', idioma: 'es', largo: 'detallado', tono: 'natural', ia: false, imagenes: true, correccion: 'corregir' }, ejecutar: true });
  });

  it('una página web pide permiso; sin permiso o sin texto no abre nada', async () => {
    const { open, grant } = setup(false);
    $('#pegar-aplicar').click();
    await settle();
    expect($('#pegar-aviso').textContent).toMatch(/Pegá/);
    set('#pegar-texto', 'https://ejemplo.com/nota');
    expect(box('#pegar-hilo').hidden).toBe(true);
    $('#pegar-aplicar').click();
    await settle();
    expect(grant).toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});

describe('hilo pegado en «Traducir y revisar»', () => {
  const thread = (replies: boolean) => `Hilo de @bcherny\n\n${URL_X}\n\n@bcherny\n\nHello world.${replies ? '\n\nRespuestas (1)\n\n@otra\n\nNice.' : ''}`;
  const setup = async (herramienta?: object, create: () => Promise<unknown> = async () => ({ translate: async (t: string) => `[${t}]`, destroy() {} }), guess?: () => Promise<string>, detector: () => Promise<unknown> = async () => ({ detect: async () => [{ detectedLanguage: 'en', confidence: 0.9 }], destroy() {} })) => {
    const store: Record<string, unknown> = herramienta ? { herramienta } : {};
    const readThread = vi.fn(async (_u: string, r: boolean) => ({ text: thread(r) as string | undefined, notice: 'Leí 1 publicación del autor.' }));
    const g = {
      Translator: { availability: async () => 'available', create },
      LanguageDetector: { availability: async () => 'available', create: detector },
    };
    await startTools(document, {
      storage: { get: async (k) => ({ [k]: store[k] }), set: async (o) => void Object.assign(store, o) },
      invented: async () => [], fetchPage: async () => 'sin-permiso', copy: async () => {}, readFile: async () => ({ text: '', name: '' }), exportPdf: async () => {}, check: async () => [], suggest: async () => [],
      readThread, guessLanguage: guess, g: g as never,
    });
    return { readThread };
  };

  it('muestra las opciones, lee lo elegido y, si se cambia, vuelve a leer', async () => {
    const { readThread } = await setup();
    expect($('#fila-hilo').hidden).toBe(true);
    set('#entrada', LINK);
    expect($('#fila-hilo').hidden).toBe(false);
    $('#ejecutar').click();
    await settle();
    expect(readThread).toHaveBeenLastCalledWith(URL_X, false);
    expect($<HTMLTextAreaElement>('#salida').value).toContain('[Hello world.]');
    set('#hilo-que', 'respuestas');
    expect($<HTMLTextAreaElement>('#entrada').value).toBe(URL_X);
    $('#ejecutar').click();
    await settle();
    expect(readThread).toHaveBeenLastCalledWith(URL_X, true);
    expect($<HTMLTextAreaElement>('#salida').value).toContain('[Nice.]');
  });

  it('desde la configuración arranca sola con lo elegido', async () => {
    const { readThread } = await setup({ texto: LINK, modo: 'traducir', opciones: { hilo: 'respuestas', idioma: 'pt' }, ejecutar: true });
    await settle();
    expect(readThread).toHaveBeenCalledWith(URL_X, true);
    expect($<HTMLSelectElement>('#a').value).toBe('pt');
    expect($('#estado').textContent).toBe('Traducido de Inglés (Estados Unidos) a Portugués (Brasil).');
  });

  it('sin el detector de la IA usa el del navegador y traduce igual', async () => {
    await setup({ texto: LINK, modo: 'traducir', opciones: {}, ejecutar: true }, undefined, async () => 'en', async () => {
      throw new Error('Model not available');
    });
    await settle();
    expect($<HTMLTextAreaElement>('#salida').value).toContain('[Hello world.]');
  });

  it('si falta bajar el detector de idioma, también pide el clic', async () => {
    await setup({ texto: LINK, modo: 'traducir', opciones: {}, ejecutar: true }, undefined, undefined, async () => {
      throw new DOMException('Requires a user gesture when availability is "downloading" or "downloadable".', 'NotAllowedError');
    });
    await settle();
    expect($('#estado').textContent).toMatch(/tocá «Traducir»/);
  });

  it('si Chrome pide otro clic para bajar el idioma, lo dice y deja el hilo cargado', async () => {
    await setup({ texto: LINK, modo: 'traducir', opciones: {}, ejecutar: true }, async () => {
      throw new Error('Requires a user gesture when availability is "downloadable".');
    });
    await settle();
    expect($('#estado').textContent).toMatch(/tocá «Traducir»/);
    expect($<HTMLTextAreaElement>('#entrada').value).toContain('Hello world.');
  });
});
