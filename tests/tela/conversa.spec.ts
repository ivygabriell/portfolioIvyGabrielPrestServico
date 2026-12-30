// "Vamos começar" sem o número e o aviso, nas duas línguas (R-05), com o relógio da página parado.
// Com o número, em whatsapp.spec.ts.
import type { Page } from '@playwright/test';
import { DURACAO_DO_AVISO } from '../../src/conversa';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { errosDosLugares, lugaresDe } from './apoio/acoes';
import { abrirMenu, botaoDoMenu } from './apoio/menu';
import { esperarReact } from './apoio/react';
import { expect, test } from './apoio/tela';

const rolagem = (page: Page) => page.evaluate(() => scrollY);

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  const botoes = (page: Page) => page.getByRole('button', { name: textos.comecar, exact: true });
  const doRodape = (page: Page) => page.getByRole('button', { name: 'WhatsApp', exact: true });
  const doMenu = (page: Page) => page.getByRole('navigation').locator(botoes(page));
  const aviso = (page: Page) => page.getByRole('status').getByText(textos.aviso, { exact: true });

  test.describe(`em ${caminho}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.install();
      await page.goto(caminho);
      await esperarReact(page);
      await page.clock.pauseAt(Date.now() + 60_000);
    });

    test('R-05: cada lugar tem a ação dele', async ({ page }) => {
      const noCabecalho = (await botaoDoMenu(page).isVisible()) ? [] : ['cabecalho'];
      const lugares = await botoes(page).evaluateAll(lugaresDe);
      expect(errosDosLugares(lugares, [...noCabecalho, 'topo', 'orcamento'])).toEqual([]);
    });

    // Em dois testes: cada seção põe mais um botão, e todos num só chegavam perto dos 30 s.
    for (const metade of [0, 1])
      test(`R-05: cada ação mostra o aviso, sem mexer na rolagem nem no foco (metade ${metade + 1})`, async ({
        page,
      }) => {
        const acoes = [...(await botoes(page).all()), doRodape(page)];
        const desta = acoes.filter((_, i) => i % 2 === metade);
        expect(desta.length).toBeGreaterThan(0);
        for (const botao of desta) {
          await botao.focus();
          // O WebKit só rola até o botão um instante depois do foco.
          // A rolagem para numa fração de pixel: por isso 0.99, e não 1.
          await expect(botao).toBeInViewport({ ratio: 0.99 });
          const antes = await rolagem(page);
          await botao.press('Enter');
          await botao.press('Enter');
          await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
          await expect(aviso(page)).toBeVisible();
          await expect(page.getByRole('status')).toBeInViewport({ ratio: 1 });
          expect(await rolagem(page)).toBe(antes);
          await expect(botao).toBeFocused();
          await page.clock.runFor(DURACAO_DO_AVISO);
          await expect(aviso(page)).toBeHidden();
          await expect(page.getByRole('status')).toHaveCSS('opacity', '0');
        }
      });

    test('R-15: a 320 px, a caixa do aviso cabe inteira na tela', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      // O da página: vindo do computador, o do menu ainda está à vista enquanto a lista se fecha.
      await page.getByRole('main').locator(botoes(page)).first().press('Enter');
      await expect(aviso(page)).toBeVisible();
      await expect(page.getByRole('status')).toBeInViewport({ ratio: 1 });
    });

    test('R-04, R-05: numa tela baixa, a rolagem mostra o botão do fim do menu, que fecha o menu e avisa', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 568, height: 320 });
      await abrirMenu(page);
      await expect(doMenu(page)).not.toBeInViewport({ ratio: 1 });
      await doMenu(page).scrollIntoViewIfNeeded();
      await expect(doMenu(page)).toBeInViewport({ ratio: 1 });
      const antes = await rolagem(page);
      await doMenu(page).click();
      await expect(doMenu(page)).toBeHidden();
      await expect(aviso(page)).toBeInViewport({ ratio: 1 });
      expect(await rolagem(page)).toBe(antes);
    });

    test('R-14: pelo teclado, o botão do menu devolve o foco ao botão Menu', async ({ page }) => {
      await page.setViewportSize({ width: 568, height: 320 });
      await botaoDoMenu(page).press('Enter');
      await doMenu(page).press('Enter');
      await expect(doMenu(page)).toBeHidden();
      await expect(botaoDoMenu(page)).toBeFocused();
    });

    // Pelo teclado, dá para sair do menu sem fechar, e ele cobriria o aviso.
    test('R-05: com o menu aberto, um botão da página também o fecha', async ({ page }) => {
      await page.setViewportSize({ width: 568, height: 320 });
      await botaoDoMenu(page).press('Enter');
      await expect(doMenu(page)).toBeVisible();
      await page.getByRole('main').locator(botoes(page)).first().press('Enter');
      await expect(doMenu(page)).toBeHidden();
      await expect(aviso(page)).toBeVisible();
    });

    test('R-14: cada botão tem 44 px de altura, a 24 px do idioma', async ({ page }) => {
      await abrirMenu(page);
      for (const botao of await botoes(page).all())
        expect((await botao.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      await page.setViewportSize({ width: 900, height: 720 });
      const idioma = await page.locator('.cabecalho-idioma').boundingBox();
      const botao = await page.getByRole('banner').locator(botoes(page)).boundingBox();
      expect((botao?.x ?? 0) - (idioma?.x ?? 0) - (idioma?.width ?? 0)).toBeGreaterThanOrEqual(24);
    });

    // O alto contraste tira o fundo e pinta o contorno transparente. O do foco está na moldura.
    // Um botão sem fundo é só texto e ícone, que continuam à vista: não perde nada.
    test('R-14: os botões e o aviso têm um contorno para o alto contraste', async ({ page }) => {
      const partes = page.locator('button:visible, [role="status"]');
      const contornos = await partes.evaluateAll((partes) =>
        partes
          .map((parte) => getComputedStyle(parte))
          .filter((e) => e.backgroundColor !== 'rgba(0, 0, 0, 0)')
          .map((e) => `${e.outlineStyle} ${e.outlineColor}`),
      );
      expect(contornos.length).toBeGreaterThanOrEqual(4);
      expect(new Set(contornos)).toEqual(new Set(['solid rgba(0, 0, 0, 0)']));
    });

    test('R-14: com movimento reduzido, o aviso aparece e some sem animação', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await botoes(page).first().press('Enter');
      await expect(aviso(page)).toBeVisible();
      await expect(page.getByRole('status')).toHaveCSS('transition-duration', '0s');
      await expect(aviso(page)).toHaveCSS('transition-duration', '0s');
      await page.clock.runFor(DURACAO_DO_AVISO);
      await expect(aviso(page)).toBeHidden();
    });

    test.describe('no celular, com toque', () => {
      test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

      test('R-05: passado o aviso, o botão tocado volta ao laranja', async ({ page }) => {
        const botao = page.getByRole('main').locator(botoes(page)).first();
        await botao.tap();
        await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
        await page.clock.runFor(DURACAO_DO_AVISO);
        await expect(page.getByRole('status')).toHaveCSS('opacity', '0');
        await expect(botao).toHaveCSS('background-color', 'rgb(242, 74, 29)');
      });
    });
  });
}
