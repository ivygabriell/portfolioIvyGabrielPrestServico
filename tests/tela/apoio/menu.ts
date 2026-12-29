import type { Page } from '@playwright/test';

export const botaoDoMenu = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });

/**
 * Abaixo de 900 px, os links do cabeçalho ficam atrás do botão. No computador, já estão à vista.
 * Espera o menu parar: no meio da abertura, o Playwright rola a página para tentar o clique.
 */
export async function abrirMenu(page: Page) {
  if (!(await botaoDoMenu(page).isVisible())) return;
  await botaoDoMenu(page).click();
  await page.locator('#cabecalho-lista').evaluate(async (lista) => {
    await Promise.all(lista.getAnimations({ subtree: true }).map(({ finished }) => finished));
  });
}

// No Mac, o Safari só leva o Tab aos links com a tecla Option.
export const tab = (motor: string) =>
  motor === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
