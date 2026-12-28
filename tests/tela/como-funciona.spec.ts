// "Como funciona" parada, com as quatro etapas prontas (R-09), nas duas línguas.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/tela';

const PAGINAS = [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
];

/** A caixa de cada elemento, com o texto que passa dela para o lado. */
const medidas = (page: Page, seletor: string) =>
  page.locator(seletor).evaluateAll((elementos) =>
    elementos.map((elemento) => {
      const { left, right, top, bottom } = elemento.getBoundingClientRect();
      const texto = elemento instanceof HTMLElement ? elemento.scrollWidth : 0;
      return { left, right: Math.max(right, left + texto), top, bottom };
    }),
  );

/** As partes do desenho e dos textos que o estilo esconde ou tira do lugar. */
const escondidas = (page: Page) =>
  page.locator('.como-etapas, .como-etapas *').evaluateAll((partes) =>
    partes
      .map((parte) => {
        const { opacity, visibility, display, transform } = getComputedStyle(parte);
        return { parte: parte.outerHTML.slice(0, 80), opacity, visibility, display, transform };
      })
      .filter(
        ({ opacity, visibility, display, transform }) =>
          opacity !== '1' || visibility !== 'visible' || display === 'none' || transform !== 'none',
      ),
  );

/** Para cada etapa, se o traço da linha está inteiro: sem tracejado ou com ele todo à mostra. */
const tracosInteiros = (page: Page) =>
  page.locator('.como-linha').evaluateAll((linhas) =>
    linhas.map((linha) => {
      const { strokeDasharray, strokeDashoffset } = getComputedStyle(linha);
      return strokeDasharray === 'none' || parseFloat(strokeDashoffset) === 0;
    }),
  );

/**
 * Os textos da seção que a própria caixa corta: mais altos que ela, ou mais largos sem poder passar
 * para o vão ao lado, que `cobertas` confere. A folga é de 0,15em: com a entrelinha 1 dos
 * títulos, o Chromium conta 0,1em da letra fora da caixa, sem nada cortado.
 */
const cortados = (page: Page) =>
  page.locator('#como h2, #como h3, #como p, #como .botao').evaluateAll((textos) =>
    textos
      .filter((texto) => {
        const { fontSize, overflowX } = getComputedStyle(texto);
        const folga = parseFloat(fontSize) * 0.15;
        return (
          texto.scrollHeight - texto.clientHeight > folga ||
          (overflowX !== 'visible' && texto.scrollWidth - texto.clientWidth > folga)
        );
      })
      .map(
        ({ textContent, scrollWidth, scrollHeight, clientWidth, clientHeight }) =>
          `${textContent}: ${scrollWidth}x${scrollHeight} em ${clientWidth}x${clientHeight}`,
      ),
  );

/** Os pares de desenho, texto e botão que se cobrem. */
async function cobertas(page: Page) {
  const partes = await medidas(
    page,
    '.como-etapas svg, .como-etapas h3, .como-etapas p, #como .botao',
  );
  expect(partes).toHaveLength(13);
  return partes.flatMap((a, i) =>
    partes
      .slice(i + 1)
      .filter(
        (b) =>
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5,
      )
      .map((b) => ({ a, b })),
  );
}

for (const { caminho, textos } of PAGINAS) {
  test(`R-09, R-14: em ${caminho}, o leitor de tela encontra quatro etapas em ordem`, async ({
    page,
  }) => {
    await page.goto(caminho);
    const itens = textos.como.map(
      ({ nome, texto }) => `
      - listitem:
        - heading "${nome}" [level=3]
        - paragraph: ${texto}`,
    );
    await expect(page.locator('#como')).toMatchAriaSnapshot(`
    - heading "${textos.secoes.como}" [level=2]
    - list:${itens.join('')}
    - button "${textos.pedirOrcamento}"
    `);
    await expect(page.locator('#como ol')).toHaveCount(1);
  });

  test(`R-15: em ${caminho}, nada fica coberto nem cortado, de 320 a 1920 px`, async ({ page }) => {
    await page.goto(caminho);
    for (const width of [320, 360, 768, 899, 900, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await cobertas(page), `cobertas a ${width} px`).toEqual([]);
      expect(await cortados(page), `cortados a ${width} px`).toEqual([]);
    }
  });

  test(`R-14: em ${caminho}, o texto mais espaçado cabe inteiro (WCAG 1.4.12)`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await page.evaluate(() =>
      document.styleSheets[0]?.insertRule(
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
      ),
    );
    await expect(page.locator('.como-etapas h3').first()).toHaveCSS('word-spacing', /^[1-9]/);
    // Em 900 px, as colunas são as mais estreitas.
    for (const width of [320, 900, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await cobertas(page), `cobertas a ${width} px`).toEqual([]);
      expect(await cortados(page), `cortados a ${width} px`).toEqual([]);
      const direitas = (await medidas(page, '#como h3, #como p, #como .botao')).map((m) => m.right);
      expect(Math.max(...direitas)).toBeLessThanOrEqual(width);
    }
  });

  test(`R-09, R-14: em ${caminho}, o movimento reduzido mostra as etapas prontas`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(caminho);
    await page.locator('#como').scrollIntoViewIfNeeded();
    expect(await escondidas(page)).toEqual([]);
    expect(await tracosInteiros(page)).toEqual([true, true, true, true]);
    expect(await violacoesDoAxe(page)).toEqual([]);
  });
}

test('R-09: em coluna no celular e lado a lado a partir de 900 px, com o mesmo chão', async ({
  page,
}) => {
  await page.goto('/');
  await page.setViewportSize({ width: 899, height: 800 });
  const emColuna = await medidas(page, '.como-etapas svg');
  expect(new Set(emColuna.map(({ left }) => left)).size).toBe(1);
  expect(emColuna.map(({ left, right }) => Math.round(right - left))).toEqual([300, 300, 300, 300]);
  await page.setViewportSize({ width: 900, height: 800 });
  const ladoALado = await medidas(page, '.como-etapas svg');
  expect(new Set(ladoALado.map(({ bottom }) => Math.round(bottom))).size).toBe(1);
  expect(new Set(ladoALado.map(({ left }) => left)).size).toBe(4);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-09, R-14: as quatro etapas já saem desenhadas do build', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.como-etapas h3:visible')).toHaveText(
      pt.como.map(({ nome }) => nome),
    );
    await expect(page.locator('.como-etapas svg:visible')).toHaveCount(4);
    await expect(page.locator('.como-linha')).toHaveCount(4);
    await expect(page.locator('.como-linha').last()).toHaveCSS('stroke', 'rgb(27, 22, 19)');
    // Cobalto, mostarda, laranja e verde, como no protótipo.
    for (const [i, cor] of [
      'rgb(45, 79, 209)',
      'rgb(240, 179, 35)',
      'rgb(242, 74, 29)',
      'rgb(30, 122, 87)',
    ].entries())
      await expect(page.locator('.como-figura').nth(i)).toHaveCSS('fill', cor);
  });

  test('R-09, R-14: nenhuma parte das etapas fica escondida', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.como-etapas p')).toHaveCount(4);
    expect(await escondidas(page)).toEqual([]);
  });

  test('R-09, R-14: a linha das quatro etapas está inteira', async ({ page }) => {
    await page.goto('/');
    expect(await tracosInteiros(page)).toEqual([true, true, true, true]);
  });
});
