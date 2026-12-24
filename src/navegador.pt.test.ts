// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { abrirNoNavegador } from './abrir-no-navegador';

it('R-03: o React assume a página em português sem aviso nem refazer o HTML', async () => {
  const resultado = await abrirNoNavegador('index.html', () => import('./navegador.pt'));
  expect(resultado).toEqual({ avisos: [], htmlMantido: true, assumida: true });
});
