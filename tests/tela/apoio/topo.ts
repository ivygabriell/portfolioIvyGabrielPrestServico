import type { Page } from '@playwright/test';

/**
 * Para a passagem do topo, que troca de serviço sozinha a cada 3,4 s: a medida pegaria um botão no
 * meio da troca de cor. O clique no serviço já marcado não muda a escolha; sem nenhum, marca o
 * primeiro. Não rola a página. Com movimento reduzido não há passagem, e nada é clicado.
 */
export const pararOTopo = (page: Page) =>
  page.evaluate(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const botoes = [...document.querySelectorAll<HTMLElement>('.topo-escolha button')];
    const marcado = botoes.find((botao) => botao.getAttribute('aria-pressed') === 'true');
    (marcado ?? botoes[0])?.click();
  });
