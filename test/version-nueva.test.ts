// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { offerUpdate } from '../src/version-nueva';

it('ofrece actualizar solo si la versión del disco no es la cargada', async () => {
  const update = vi.fn(async () => {});
  await offerUpdate(document, { loaded: '1.0.1', onDisk: async () => '1.0.1', update });
  await offerUpdate(document, { loaded: '1.0.1', onDisk: async () => Promise.reject(new Error('x')), update });
  expect(document.querySelector('#version-nueva')).toBeNull();
  await offerUpdate(document, { loaded: '1.0.1', onDisk: async () => '1.0.2', update });
  expect(document.querySelector('#version-nueva')!.textContent).toContain('1.0.2');
  document.querySelector<HTMLElement>('#version-nueva button')!.click();
  expect(update).toHaveBeenCalledOnce();
});
