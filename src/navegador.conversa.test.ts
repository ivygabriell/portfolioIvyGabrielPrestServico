// @vitest-environment node
import { expect, it } from 'vitest';
import { errosDosLugares, lugaresDe } from '../tests/tela/apoio/acoes';
import { abrirNoNavegador } from './abrir-no-navegador';

const NUMERO = '5500900000000';

// O navegador não recebe o número: ele lê do HTML pronto o link que o build pôs.
it('R-05: o React assume a página com o número sem aviso, e os links continuam', async () => {
  const resultado = await abrirNoNavegador('index.html', () => import('./navegador.pt'), {
    producao: false,
    whatsapp: NUMERO,
  });
  expect(resultado).toEqual({ avisos: [], htmlMantido: true, assumida: true });
  const lugares = lugaresDe([...document.querySelectorAll(`a[href*="${NUMERO}"]`)]);
  const hoje = ['menu', 'cabecalho', 'topo', 'orcamento', 'rodape'];
  expect(errosDosLugares(lugares, hoje)).toEqual([]);
});
