// @vitest-environment node
import { expect, it } from 'vitest';
import { abrirNoNavegador } from './abrir-no-navegador';

it('R-16: o React assume a 404 em português sem aviso nem refazer o HTML', async () => {
  const resultado = await abrirNoNavegador('404.html', () => import('./navegador.pt'));
  expect(resultado).toEqual({ avisos: [], htmlMantido: true, assumida: true });
});
