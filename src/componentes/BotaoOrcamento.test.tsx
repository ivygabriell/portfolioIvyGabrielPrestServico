// @vitest-environment jsdom
// O ponto único de "Pedir orçamento" (R-05): a ação é trocada só em src/orcamento.ts, como o chat
// fará, e a página inteira tem de seguir.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Inicio } from '../paginas/Inicio';
import { en } from '../textos/en';
import { pt } from '../textos/pt';

const outraAcao = vi.hoisted(() => vi.fn());
vi.mock('../orcamento', async (original) => ({
  ...(await original<typeof import('../orcamento')>()),
  pedirOrcamento: outraAcao,
}));

it.each([pt, en])(
  'R-05: trocar a ação num ponto só muda todos os botões, em $lang',
  async (textos) => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    // O jsdom não tem o observador nem a preferência de movimento que os bots das seções usam.
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    const raiz = createRoot(document);
    await act(async () => raiz.render(<Inicio textos={textos} />));

    const chamadas = [...document.querySelectorAll('button')]
      .filter((botao) => botao.textContent === textos.pedirOrcamento)
      .map((botao) => {
        outraAcao.mockClear();
        botao.click();
        return outraAcao.mock.calls.length;
      });
    // Fim do menu, cabeçalho, topo e chamada final.
    expect(chamadas).toEqual([1, 1, 1, 1]);
    await act(async () => raiz.unmount());
  },
);
