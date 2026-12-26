// O link que troca de idioma na mesma seção, nas duas línguas (R-03).
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { abrirMenu, botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

const linkDeIdioma = (page: Page) => page.getByRole('banner').locator('a[hreflang]:visible');

for (const { caminho, outro, lang, textos } of [
  { caminho: '/', outro: '/en/', lang: 'en', textos: en },
  { caminho: '/en/', outro: '/', lang: 'pt-BR', textos: pt },
]) {
  const { curto, nome } = (caminho === '/' ? pt : en).outroIdioma;
  const duvidas = (page: Page) => page.getByRole('heading', { name: textos.secoes.duvidas });

  test.describe(`de ${caminho}`, () => {
    test('R-03: o link diz o idioma, com o nome inteiro no celular', async ({ page }) => {
      await page.goto(caminho);
      const celular = await botaoDoMenu(page).isVisible();
      await abrirMenu(page);
      await expect(linkDeIdioma(page)).toHaveCount(1);
      await expect(linkDeIdioma(page)).toHaveText(celular ? nome : curto);
      await expect(linkDeIdioma(page)).toHaveAccessibleName(celular ? nome : `${curto}, ${nome}`);
      await expect(linkDeIdioma(page)).toHaveAttribute('lang', lang);
      await expect(linkDeIdioma(page)).toHaveAttribute('hreflang', lang);
    });

    test('R-03: quem chegou rolando a Dúvidas troca de idioma em Dúvidas', async ({
      page,
      viewport,
    }) => {
      // Baixa, para Dúvidas chegar ao alto da tela mesmo sendo quase a última.
      await page.setViewportSize({ width: viewport?.width ?? 360, height: 400 });
      await page.goto(caminho);
      await abrirMenu(page);
      await linkDeIdioma(page).focus();
      await page.locator('#duvidas').evaluate((secao) => secao.scrollIntoView());
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(`${outro}#duvidas`);
      await expect(duvidas(page)).toBeInViewport({ ratio: 1 });
    });

    test('R-03: quem escolheu Dúvidas e rolou até Sob medida troca em Sob medida', async ({
      page,
    }) => {
      await page.goto(`${caminho}#duvidas`);
      await abrirMenu(page);
      await linkDeIdioma(page).focus();
      await page.locator('#medida').evaluate((secao) => secao.scrollIntoView());
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(`${outro}#medida`);
    });

    // No computador, a página acaba antes de Dúvidas chegar ao alto: Quem faz fica acima dela.
    test('R-03: no fim da página, a escolhida no menu continua valendo', async ({ page }) => {
      await page.goto(`${caminho}#duvidas`);
      await abrirMenu(page);
      await linkDeIdioma(page).focus();
      await page.locator('#duvidas').evaluate((secao) => secao.scrollIntoView());
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(`${outro}#duvidas`);
    });

    test('R-03: quem escolheu Dúvidas e subiu para trocar abre em Dúvidas', async ({ page }) => {
      await page.goto(`${caminho}#duvidas`);
      await page.evaluate(() => scrollTo(0, 0));
      await abrirMenu(page);
      await linkDeIdioma(page).click();
      await expect(page).toHaveURL(`${outro}#duvidas`);
      await expect(duvidas(page)).toBeInViewport({ ratio: 1 });
    });

    test('R-03: no topo, o link vai para a página sem #', async ({ page }) => {
      await page.goto(`${caminho}#top`);
      await abrirMenu(page);
      await linkDeIdioma(page).click();
      await expect(page).toHaveURL(outro);
    });

    // O WebKit do Playwright não abre outra aba: confere o endereço que ela receberia.
    test('R-03: o menu de contexto, que abre em outra aba, já tem a seção', async ({ page }) => {
      await page.goto(`${caminho}#duvidas`);
      await page.evaluate(() => scrollTo(0, 0));
      await abrirMenu(page);
      await linkDeIdioma(page).click({ button: 'right' });
      await expect(linkDeIdioma(page)).toHaveAttribute('href', new RegExp(`${outro}#duvidas$`));
      await expect(page).toHaveURL(`${caminho}#duvidas`);
    });

    test('R-03: volta e avança seguem funcionando depois da troca', async ({ page }) => {
      await page.goto(`${caminho}#duvidas`);
      await page.evaluate(() => scrollTo(0, 0));
      await abrirMenu(page);
      await linkDeIdioma(page).click();
      await expect(page).toHaveURL(`${outro}#duvidas`);
      await page.goBack();
      await expect(page).toHaveURL(`${caminho}#duvidas`);
      await page.goForward();
      await expect(page).toHaveURL(`${outro}#duvidas`);
      await expect(duvidas(page)).toBeInViewport({ ratio: 1 });
    });
  });
}
