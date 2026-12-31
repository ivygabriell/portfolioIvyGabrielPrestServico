// O tablet que gira com vários itens abertos em Serviços e em Dúvidas (R-08, R-12, R-14). De 900 px em
// diante só um fica aberto: os de cima fecham de uma vez, e a página não pode perder a pessoa.
import type { Page } from '@playwright/test';
import { esperarReact } from './apoio/react';
import { expect, test } from './apoio/tela';

const EM_PE = { width: 820, height: 1180 };
const DEITADO = { width: 1180, height: 820 };
/** Onde o título do item que ficou aberto para, a partir do alto da tela. */
const NO_ALTO = 70;

const titulos = (page: Page, secao: string) => page.locator(`${secao} h3 button`);

/** Com o tablet em pé, abre os cinco primeiros itens. O último tocado é o quinto. */
async function abrirCinco(page: Page, secao: string) {
  await page.setViewportSize(EM_PE);
  await page.goto('/');
  await esperarReact(page);
  for (const i of [1, 2, 3, 4]) await titulos(page, secao).nth(i).click();
  await expect(page.locator(`${secao} [aria-expanded="true"]`)).toHaveCount(5);
}

/** Rola até o elemento ficar a essa distância do alto da tela, e espera a página avisar que rolou. */
const levar = (page: Page, qual: string, distancia: number) =>
  page.evaluate(
    async ({ qual, distancia }) => {
      const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
      const alvo = document.querySelector(qual);
      if (!alvo) throw new Error(`não há ${qual}`);
      // O que ainda abre em cima empurra o alvo.
      const mudaDeLugar = (a: Animation) =>
        a instanceof CSSTransition && /grid|flex|padding|parte/.test(a.transitionProperty);
      while (document.getAnimations().some(mudaDeLugar)) await quadro();
      scrollBy({ top: alvo.getBoundingClientRect().top - distancia, behavior: 'instant' });
      await quadro();
      await quadro();
    },
    { qual, distancia },
  );

/** Espera os itens pararem de mudar de tamanho. */
const esperarParar = (page: Page) =>
  page.waitForFunction(
    () =>
      !document
        .getAnimations()
        .some(
          (a) => a instanceof CSSTransition && /grid|flex|padding|parte/.test(a.transitionProperty),
        ),
  );

/** Deita o tablet e espera a seção parar com um item só. */
async function deitar(page: Page, secao: string) {
  await page.setViewportSize(DEITADO);
  await expect(page.locator(`${secao} [aria-expanded="true"]`)).toHaveCount(1);
  await esperarParar(page);
}

/** Põe o tablet em pé de novo e espera a seção voltar a ser uma lista, em que o aberto fecha. */
async function levantar(page: Page, secao: string) {
  await page.setViewportSize(EM_PE);
  await expect(page.locator(`${secao} [aria-disabled]`)).toHaveCount(0);
  await esperarParar(page);
}

const alto = (page: Page, secao: string, i: number) =>
  page
    .locator(`${secao} h3`)
    .nth(i)
    .evaluate((titulo) => titulo.getBoundingClientRect().top);

for (const [secao, requisito] of [
  ['#servicos', 'R-08'],
  ['#duvidas', 'R-12'],
] as const)
  test.describe(`em ${secao}`, () => {
    test.use({ viewport: EM_PE });

    test(`${requisito}: quem lê o último item tocado continua nele quando o tablet gira`, async ({
      page,
    }) => {
      await abrirCinco(page, secao);
      await levar(page, `${secao} li[data-atual]`, 200);
      await deitar(page, secao);
      await expect(titulos(page, secao).nth(4)).toHaveAttribute('aria-expanded', 'true');
      expect(Math.abs((await alto(page, secao, 4)) - NO_ALTO)).toBeLessThan(2);
    });

    test(`${requisito}: com movimento reduzido, também`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await abrirCinco(page, secao);
      await levar(page, `${secao} li[data-atual]`, 200);
      await deitar(page, secao);
      expect(Math.abs((await alto(page, secao, 4)) - NO_ALTO)).toBeLessThan(2);
    });

    for (const reducedMotion of ['no-preference', 'reduce'] as const)
      test(`${requisito}: quem deita e desvira o tablet sem tocar em nada continua no item, com movimento "${reducedMotion}"`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion });
        await abrirCinco(page, secao);
        await levar(page, `${secao} li[data-atual]`, 200);
        await deitar(page, secao);
        await levantar(page, secao);
        await expect(page.locator(`${secao} [aria-expanded="true"]`)).toHaveCount(1);
        await expect(titulos(page, secao).nth(4)).toHaveAttribute('aria-expanded', 'true');
        expect(Math.abs((await alto(page, secao, 4)) - NO_ALTO)).toBeLessThan(2);
      });

    test(`${requisito}: quem está no alto da página não é levado à seção quando o tablet gira`, async ({
      page,
    }) => {
      await abrirCinco(page, secao);
      // Passou pela seção e saiu dela.
      await levar(page, `${secao} li[data-atual]`, 200);
      await levar(page, 'body', 0);
      await deitar(page, secao);
      expect(await page.evaluate(() => scrollY)).toBe(0);
    });

    test(`${requisito}: quem lê o fim da página não é levado à seção quando o tablet gira`, async ({
      page,
    }) => {
      await abrirCinco(page, secao);
      await levar(page, `${secao} li[data-atual]`, 200);
      await levar(page, '.rodape', 300);
      await deitar(page, secao);
      await expect(titulos(page, secao).nth(4)).not.toBeInViewport();
    });
  });

test('R-14: o foco num serviço que fecha quando o tablet gira vai para o título dele', async ({
  page,
}) => {
  await abrirCinco(page, '#servicos');
  await page.locator('#servico-2 .botao').focus();
  await deitar(page, '#servicos');
  await expect(titulos(page, '#servicos').nth(1)).toBeFocused();
});

test('R-14: o foco no serviço que fica aberto quando o tablet gira continua onde estava', async ({
  page,
}) => {
  await abrirCinco(page, '#servicos');
  await page.locator('#servico-5 .botao').focus();
  await deitar(page, '#servicos');
  await expect(page.locator('#servico-5 .botao')).toBeFocused();
});
