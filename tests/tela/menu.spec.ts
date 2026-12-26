// O menu do celular, nas duas línguas (R-04). No projeto do computador, ele roda na maior largura
// que ainda tem o botão.
import type { Locator, Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { botaoDoMenu, tab } from './apoio/menu';
import { expect, test } from './apoio/tela';

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  const duvidas = (page: Page) =>
    page.getByRole('banner').getByRole('link', { name: textos.secoes.duvidas });

  const pedir = (parte: Locator) => parte.getByRole('button', { name: textos.pedirOrcamento });

  test.describe(`em ${caminho}`, () => {
    test.beforeEach(async ({ page, viewport }) => {
      const { width, height } = viewport ?? { width: 360, height: 640 };
      await page.setViewportSize({ width: Math.min(width, 899), height });
      await page.goto(caminho);
    });

    test('R-04: o botão abre e fecha o menu', async ({ page }) => {
      await expect(duvidas(page)).toBeHidden();
      await botaoDoMenu(page).click();
      await expect(duvidas(page)).toBeInViewport({ ratio: 1 });
      await botaoDoMenu(page).click();
      await expect(duvidas(page)).toBeHidden();
    });

    test('R-04: o menu fecha ao escolher uma seção', async ({ page }) => {
      await botaoDoMenu(page).click();
      await duvidas(page).click();
      await expect(duvidas(page)).toBeHidden();
    });

    test('R-04: o menu fecha ao tocar fora', async ({ page }) => {
      await botaoDoMenu(page).click();
      await expect(duvidas(page)).toBeVisible();
      await page.mouse.click(5, 600);
      await expect(duvidas(page)).toBeHidden();
    });

    test('R-04: numa tela baixa, a rolagem mostra o menu até o fim', async ({ page }) => {
      await page.setViewportSize({ width: 568, height: 320 });
      await botaoDoMenu(page).click();
      const ultimo = pedir(page.getByRole('navigation'));
      await expect(ultimo).not.toBeInViewport({ ratio: 1 });
      await ultimo.scrollIntoViewIfNeeded();
      await expect(ultimo).toBeInViewport({ ratio: 1 });
    });

    // O alto contraste tira o fundo e a sombra, e pinta o contorno transparente.
    test('R-14: a lista aberta tem um contorno para o alto contraste', async ({ page }) => {
      await botaoDoMenu(page).click();
      const lista = page.getByRole('banner').getByRole('list');
      await expect(lista).toHaveCSS('outline', /solid/);
      await expect(lista).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
    });

    test('R-04: Esc fecha o menu e devolve o foco ao botão', async ({ page }) => {
      await botaoDoMenu(page).press('Enter');
      await duvidas(page).focus();
      await page.keyboard.press('Escape');
      await expect(duvidas(page)).toBeHidden();
      await expect(botaoDoMenu(page)).toBeFocused();
    });

    test('R-14: com o menu fechado, o teclado pula os links dele', async ({
      page,
      browserName,
    }) => {
      await botaoDoMenu(page).focus();
      await page.keyboard.press(tab(browserName));
      await expect(pedir(page.locator('.topo'))).toBeFocused();
    });

    test('R-14: com o menu aberto, o teclado vai do botão ao primeiro link', async ({
      page,
      browserName,
    }) => {
      await botaoDoMenu(page).press('Enter');
      await page.keyboard.press(tab(browserName));
      await expect(page.getByRole('link', { name: textos.secoes.servicos }).first()).toBeFocused();
    });

    test('R-14: depois de escolher, o teclado segue da seção', async ({ page, browserName }) => {
      await botaoDoMenu(page).press('Enter');
      await duvidas(page).press('Enter');
      await expect(page).toHaveURL(`${caminho}#duvidas`);
      await page.keyboard.press(tab(browserName));
      await expect(pedir(page.locator('#orcamento'))).toBeFocused();
    });
  });
}
