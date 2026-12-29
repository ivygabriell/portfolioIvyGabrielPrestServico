// @vitest-environment node
import { expect, it } from 'vitest';
import { abrirNoNavegador } from './abrir-no-navegador';

// O navegador não sabe a versão: ele a lê da marca do HTML pronto. Lida errada, o React refaria a
// página e mostraria na produção o trabalho sem endereço.
it('R-17: o React assume a página de produção sem trazer de volta o que ela esconde', async () => {
  const resultado = await abrirNoNavegador('index.html', () => import('./navegador.pt'), {
    producao: true,
    site: 'https://example.com',
  });
  expect(resultado).toEqual({ avisos: [], htmlMantido: true, assumida: true });
  expect(document.querySelectorAll('#trabalhos button.trabalho-acao')).toHaveLength(0);
});
