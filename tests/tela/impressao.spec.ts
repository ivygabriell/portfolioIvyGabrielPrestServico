// A página no papel (R-14). O navegador não imprime os fundos, a não ser que a pessoa peça: o que se
// lê não pode depender deles. O que cada seção mostra ou esconde no papel está no teste dela.
import type { Page } from '@playwright/test';
import { expect, test } from './apoio/tela';

/** O contraste mínimo de um texto comum com o papel branco. */
const MINIMO = 4.5;

/** O que sai no papel com a cor clara demais, ou por cima de um fundo de cor. Os bots e as fotos são desenho. */
const ilegiveis = (page: Page) =>
  page.evaluate((minimo) => {
    const luz = (cor: string) => {
      const [r = 0, g = 0, b = 0] = (cor.match(/[\d.]+/g) ?? [])
        .slice(0, 3)
        .map((parte) => Number(parte) / 255)
        .map((parte) => (parte <= 0.04045 ? parte / 12.92 : ((parte + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contraste = (cor: string) => 1.05 / (luz(cor) + 0.05);
    const temTexto = (elemento: Element) =>
      [...elemento.childNodes].some((no) => no instanceof Text && no.data.trim() !== '');
    const temFundo = (elemento: Element, parte?: string) => {
      const { backgroundColor, backgroundImage, content } = getComputedStyle(elemento, parte);
      if (parte !== undefined && content === 'none') return false;
      const semCor = ['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'].includes(backgroundColor);
      return !semCor || backgroundImage !== 'none';
    };
    return [...document.querySelectorAll('header, header *, main, main *, footer, footer *')]
      .filter((elemento) => !elemento.closest('.bot, .foto'))
      .filter((elemento) => elemento.checkVisibility({ visibilityProperty: true }))
      .flatMap((elemento) => {
        const { color, stroke } = getComputedStyle(elemento);
        const nome = `${elemento.className || elemento.tagName} ${elemento.textContent?.slice(0, 30)}`;
        return [
          ...(temTexto(elemento) && contraste(color) < minimo ? [`letra clara: ${nome}`] : []),
          ...(elemento.matches('svg') && stroke !== 'none' && contraste(stroke) < minimo
            ? [`traço claro: ${nome}`]
            : []),
          ...([undefined, '::before', '::after'].some((parte) => temFundo(elemento, parte))
            ? [`fundo: ${nome}`]
            : []),
        ];
      });
  }, MINIMO);

for (const caminho of ['/', '/en/']) {
  test(`R-14: em ${caminho}, no papel, todo texto e ícone se lê sem o fundo`, async ({ page }) => {
    // Quem usa o tema escuro também imprime em papel branco.
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(caminho);
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    expect(await ilegiveis(page)).toEqual([]);
  });
}

test('R-14, R-16: na página não encontrada, no papel, todo texto e ícone se lê sem o fundo', async ({
  page,
  guarda,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await guarda.abrir404(page, '/nao-existe/');
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  expect(await ilegiveis(page)).toEqual([]);
});

test('R-11, R-14: no papel, a legenda em cima da foto tem fundo branco, mesmo sem os outros fundos', async ({
  page,
}) => {
  await page.goto('/');
  await page.emulateMedia({ media: 'print' });
  const legenda = page.locator('.sobre-legenda');
  await expect(legenda).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(legenda).toHaveCSS('print-color-adjust', 'exact');
});

// Uma folha A4 em pé, em que o cabeçalho é o do celular, e deitada, em que é o do computador.
for (const width of [794, 1123])
  test(`R-14: numa folha de ${width} px, o cabeçalho sai sem os botões que só servem na tela`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const daTela = page.locator('.botao-de-ajuste, .cabecalho-menu > button');
    await expect(daTela.filter({ visible: true }).first()).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await expect(daTela.filter({ visible: true })).toHaveCount(0);
    await expect(page.locator('header .logo')).toBeVisible();
  });
