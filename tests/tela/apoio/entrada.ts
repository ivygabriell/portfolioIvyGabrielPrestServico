import { expect, type Locator } from '@playwright/test';

/**
 * Leva a parte à tela e espera o grupo dela acabar de entrar. O bloco entra 26 px abaixo do lugar, e
 * o clique do Playwright, dado no mesmo instante em que a página rola, cairia fora dele.
 */
export async function esperarEntrada(parte: Locator) {
  await parte.scrollIntoViewIfNeeded();
  const movendo = () =>
    parte.evaluate((elemento) => {
      const grupo = elemento.closest('ul, ol') ?? elemento;
      const esperando = grupo.querySelectorAll('[data-espera]').length;
      return esperando + grupo.getAnimations({ subtree: true }).length;
    });
  await expect.poll(movendo).toBe(0);
}
