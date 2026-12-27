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

const medidas = (page: Page, seletor: string) =>
  page.locator(seletor).evaluateAll((elementos) =>
    elementos.map((elemento) => {
      const { left, right, top, bottom } = elemento.getBoundingClientRect();
      return { left, right, top, bottom };
    }),
  );

/** O que esconderia ou mudaria uma etapa: o estilo de cada parte do desenho e dos textos. */
const aparencia = (page: Page) =>
  page.locator('.como-etapas *').evaluateAll((partes) =>
    partes.map((parte) => {
      const { opacity, visibility, display, fill, stroke, transform } = getComputedStyle(parte);
      return { opacity, visibility, display, fill, stroke, transform };
    }),
  );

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

  test(`R-15: em ${caminho}, nenhuma etapa cobre outra nem o botão, de 320 a 1920 px`, async ({
    page,
  }) => {
    await page.goto(caminho);
    for (const width of [320, 360, 768, 899, 900, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const partes = await medidas(page, '.como-etapas svg, .como-etapas h3, .como-etapas p');
      const [botao] = await medidas(page, '#como .botao');
      const todas = [...partes, ...(botao ? [botao] : [])];
      expect(todas).toHaveLength(13);
      const cobertas = todas.flatMap((a, i) =>
        todas
          .slice(i + 1)
          .filter(
            (b) =>
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5,
          )
          .map((b) => ({ width, a, b })),
      );
      expect(cobertas).toEqual([]);
    }
  });

  test(`R-09, R-14: em ${caminho}, o movimento reduzido mostra as etapas prontas`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(caminho);
    await page.locator('#como').scrollIntoViewIfNeeded();
    const partes = await aparencia(page);
    expect(partes.length).toBeGreaterThan(30);
    expect(
      partes.filter(
        ({ opacity, visibility, display, transform }) =>
          opacity !== '1' || visibility !== 'visible' || display === 'none' || transform !== 'none',
      ),
    ).toEqual([]);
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
});
