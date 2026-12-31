// @vitest-environment node
import { act } from 'react';
import { expect, it } from 'vitest';
import { abrirNoNavegador } from './abrir-no-navegador';

it('R-17: o React assume a página de produção sem mudá-la, e o trabalho sem endereço avisa ao clique', async () => {
  const resultado = await abrirNoNavegador('index.html', () => import('./navegador.pt'), {
    producao: true,
    site: 'https://example.com',
  });
  expect(resultado).toEqual({ avisos: [], htmlMantido: true, assumida: true });
  const semEndereco = document.querySelectorAll<HTMLElement>('#trabalhos button.trabalho-acao');
  expect(semEndereco).toHaveLength(12);
  await act(async () => semEndereco[0]?.click());
  expect(document.querySelector('#trabalhos [aria-live]')?.textContent).toBe(
    'Aqui abre o site deste trabalho: Sistema da oficina. Ele ainda vai ser criado.',
  );
});
