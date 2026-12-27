import type { Page } from '@playwright/test';

/** Os textos e os botões à vista em Serviços que o bot cobre agora (R-06). */
export const cobertosPeloBot = (page: Page) =>
  page.locator('#servicos').evaluate((secao) => {
    const bot = secao.querySelector('.bot svg')?.getBoundingClientRect();
    if (!bot) throw new Error('não há bot em Serviços');
    const caixas = [...secao.querySelectorAll('h2, p, h3, li, button')]
      .filter((parte) => parte.checkVisibility({ visibilityProperty: true }))
      .flatMap((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        const doBotao = parte.matches('button') ? [parte.getBoundingClientRect()] : [];
        return [...texto.getClientRects(), ...doBotao].map((caixa) => ({ parte, caixa }));
      });
    return caixas
      .filter(
        ({ caixa }) =>
          caixa.left < bot.right &&
          caixa.right > bot.left &&
          caixa.top < bot.bottom &&
          caixa.bottom > bot.top,
      )
      .map(({ parte }) => `${innerWidth} px: ${parte.textContent}`);
  });
