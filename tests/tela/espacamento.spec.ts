// O cabeçalho com o espaçamento de texto da WCAG 1.4.12, que quem lê melhor assim põe no navegador
// (R-14), e sem ele, com o desenho aprovado.
// https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html
import type { Page } from '@playwright/test';
import { abrirMenu, botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

/** Uma folha construída por script: a CSP do site não a barra. */
async function espacar(page: Page) {
  await page.evaluate(() => {
    const folha = new CSSStyleSheet();
    folha.replaceSync(
      '* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important; }',
    );
    document.adoptedStyleSheets = [folha];
  });
  // 0,12 da letra de 16 px. Sem isto, a folha barrada deixaria o teste passar sem medir nada.
  await expect(page.locator('body')).toHaveCSS('letter-spacing', '1.92px');
}

/** O que do cabeçalho sai da tela ou fica por cima de outra parte, em cada largura. */
async function errosDoCabecalho(page: Page, larguras: number[]) {
  const erros: string[] = [];
  for (const width of larguras) {
    await page.setViewportSize({ width, height: 720 });
    const daLargura = await page.locator('.cabecalho').evaluate((cabecalho) => {
      const partes = [...cabecalho.querySelectorAll('a, button')]
        .filter((parte) => parte.checkVisibility({ visibilityProperty: true }))
        .map((parte) => ({
          nome: parte.textContent || parte.ariaLabel,
          caixa: parte.getBoundingClientRect(),
        }));
      const fora = partes
        .filter(({ caixa }) => caixa.left < 0 || caixa.right > innerWidth)
        .map(({ nome }) => `${nome} sai da tela`);
      const juntas = partes.flatMap((uma, i) =>
        partes
          .slice(i + 1)
          .filter(
            ({ caixa }) =>
              caixa.left < uma.caixa.right - 0.5 &&
              uma.caixa.left < caixa.right - 0.5 &&
              caixa.top < uma.caixa.bottom - 0.5 &&
              uma.caixa.top < caixa.bottom - 0.5,
          )
          .map(({ nome }) => `${uma.nome} e ${nome} se cobrem`),
      );
      const { bottom } = cabecalho.getBoundingClientRect();
      const embaixo = partes
        .filter(({ caixa }) => caixa.bottom > bottom)
        .map(({ nome }) => `${nome} passa da borda de baixo`);
      return [...fora, ...juntas, ...embaixo];
    });
    erros.push(...daLargura.map((erro) => `${width} px: ${erro}`));
  }
  return erros;
}

const LARGURAS = [
  320, 360, 899, 900, 935, 970, 1000, 1024, 1060, 1061, 1100, 1150, 1200, 1240, 1241, 1280, 1440,
];

// Sem isto, a lista do menu ainda estaria se fechando ao mudar a largura.
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const caminho of ['/', '/en/']) {
  test(`R-14: em ${caminho}, com o espaçamento da WCAG, o cabeçalho cabe em toda largura`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await page.evaluate(() => document.fonts.ready);
    await espacar(page);
    expect(await errosDoCabecalho(page, LARGURAS)).toEqual([]);
  });

  test(`R-14: em ${caminho}, com o espaçamento da WCAG, o menu aberto não cobre o botão que o fecha`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(caminho);
    await page.evaluate(() => document.fonts.ready);
    await espacar(page);
    await abrirMenu(page);
    await botaoDoMenu(page).click({ timeout: 2000 });
    await expect(page.locator('#cabecalho-lista')).toBeHidden();
  });

  test(`R-04: em ${caminho}, com o espaçamento normal, o cabeçalho é uma linha de 68 ou 80 px`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await page.evaluate(() => document.fonts.ready);
    expect(await errosDoCabecalho(page, LARGURAS)).toEqual([]);
    const alturas: Record<number, number> = {};
    for (const width of LARGURAS) {
      await page.setViewportSize({ width, height: 720 });
      alturas[width] = await page.locator('.cabecalho').evaluate((parte) => parte.clientHeight);
    }
    const aprovadas = LARGURAS.map((largura) => [largura, largura < 900 ? 68 : 80]);
    expect(alturas).toEqual(Object.fromEntries(aprovadas));
  });
}
