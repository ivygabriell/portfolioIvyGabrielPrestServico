// Os aparelhos com telas vivas (R-07, R-15), numa página de teste que não vai para o visitante.
import type { Page } from '@playwright/test';
import { TEXTOS_DAS_TELAS } from '../../src/textos/telas';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/bancada';

test.use({ nomeDaBancada: 'dos-aparelhos' });

const TOTAL_DE_TEXTOS = Object.values(TEXTOS_DAS_TELAS).flatMap(({ ia, atendimento }) => [
  ...Object.values(ia),
  ...Object.values(atendimento),
]).length;
const LARGURAS = [320, 360, 768, 1280, 1920];

/** Quanto o desenho de cada quadro foge da largura do lugar, em pixels. */
const folgas = (page: Page) =>
  page.locator('.quadro').evaluateAll((quadros) =>
    quadros.map((quadro) => {
      const desenho = quadro.firstElementChild?.getBoundingClientRect() ?? new DOMRect();
      const lugar = quadro.getBoundingClientRect();
      return Math.max(
        Math.abs(desenho.width - lugar.width),
        Math.abs(desenho.height - lugar.height),
      );
    }),
  );

/** Quantos textos a tela mostra e os que passam da borda dela, que os cortaria. */
const medirTextos = (page: Page) =>
  page.locator('.tela').evaluateAll((telas) => {
    let medidos = 0;
    const cortados = telas.flatMap((tela) => {
      const borda = tela.getBoundingClientRect();
      const textos = document.createTreeWalker(tela, NodeFilter.SHOW_TEXT);
      const achados: string[] = [];
      while (textos.nextNode()) {
        const parte = document.createRange();
        parte.selectNodeContents(textos.currentNode);
        const { left, right, top, bottom, width } = parte.getBoundingClientRect();
        const dentro =
          left >= borda.left - 0.5 &&
          right <= borda.right + 0.5 &&
          top >= borda.top - 0.5 &&
          bottom <= borda.bottom + 0.5;
        if (width === 0) continue;
        medidos += 1;
        if (!dentro) achados.push(`${innerWidth} px: ${textos.currentNode.textContent}`);
      }
      return achados;
    });
    return { medidos, cortados };
  });

test('R-14: o leitor de tela ignora os aparelhos, nada neles recebe foco, e o axe não acusa', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - main:
      - heading "Bancada dos aparelhos" [level=1]
      - button "0 cliques"
  `);
  const focaveis = ':is(a, button, input, select, textarea, summary, [tabindex])';
  await expect(page.locator(`.aparelho ${focaveis}`)).toHaveCount(0);
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test('R-15: o desenho encolhe com o lugar, de 320 a 1920 px', async ({ page, abrirBancada }) => {
  await abrirBancada();
  for (const width of LARGURAS) {
    await page.setViewportSize({ width, height: 800 });
    const medidas = await folgas(page);
    expect(medidas.length).toBeGreaterThan(0);
    expect(Math.max(...medidas), `${width} px`).toBeLessThan(1);
  }
});

test('R-15: nenhum texto passa da borda da tela do aparelho, de 320 a 1920 px', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  for (const width of LARGURAS) {
    await page.setViewportSize({ width, height: 800 });
    const { medidos, cortados } = await medirTextos(page);
    expect(cortados).toEqual([]);
    // As duas telas nas duas línguas e o exemplo, que perde o menu na tela pequena.
    expect(medidos, `${width} px`).toBeGreaterThanOrEqual(TOTAL_DE_TEXTOS);
  }
});

test('R-15: a tela pequena perde o detalhe que não cabe', async ({ page, abrirBancada }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrirBancada();
  const menu = page.locator('.tela-exemplo-menu').first();
  await expect(menu).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(menu).toBeHidden();
});

/** Os textos da tela de cada aparelho, na ordem em que aparecem. */
const textosDe = (page: Page, seletor: string) =>
  page.locator(seletor).evaluateAll((telas) =>
    telas.map((tela) => {
      const textos = document.createTreeWalker(tela, NodeFilter.SHOW_TEXT);
      const achados: string[] = [];
      while (textos.nextNode()) achados.push(textos.currentNode.textContent ?? '');
      return achados;
    }),
  );

test('R-07: a tela da IA traz todos os textos dela, nas duas línguas', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  const [emPortugues, emIngles] = await textosDe(page, '.tela-ia');
  expect(emPortugues).toEqual(expect.arrayContaining(Object.values(TEXTOS_DAS_TELAS['pt-BR'].ia)));
  expect(emIngles).toEqual(expect.arrayContaining(Object.values(TEXTOS_DAS_TELAS.en.ia)));
});

test('R-07: a tela do atendimento traz todos os textos dela, nas duas línguas', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  const [emPortugues, emIngles] = await textosDe(page, '.tela-atendimento');
  expect(emPortugues).toEqual(
    expect.arrayContaining(Object.values(TEXTOS_DAS_TELAS['pt-BR'].atendimento)),
  );
  expect(emIngles).toEqual(expect.arrayContaining(Object.values(TEXTOS_DAS_TELAS.en.atendimento)));
});

test('R-15: as telas usam a fonte do site', async ({ page, abrirBancada }) => {
  await abrirBancada();
  const fontes = await page
    .locator('.tela, .tela *')
    .evaluateAll((partes) => [
      ...new Set(partes.map((parte) => getComputedStyle(parte).fontFamily)),
    ]);
  expect(fontes).toEqual([await page.evaluate(() => getComputedStyle(document.body).fontFamily)]);
});

test('R-15: o texto das telas não vai para o JavaScript', async ({ page, abrirBancada }) => {
  const script = page.waitForResponse('/bancada/script.js');
  await abrirBancada();
  await expect(page.locator('.tela-ia').first()).toContainText('Madeira de pinho');
  const codigo = await (await script).text();
  expect(codigo).not.toContain('Madeira de pinho');
  expect(codigo).not.toContain('Pine wood');
  expect(codigo).not.toContain('Luminária');
});

test('R-07: a seção muda de estado, e a tela continua a mesma', async ({ page, abrirBancada }) => {
  await abrirBancada();
  const tela = await page.locator('.tela').first().elementHandle();
  await page.locator('.bancada-botao').click({ position: { x: 5, y: 5 } });
  await expect(page.getByRole('button')).toHaveText(/^1 cliques/);
  expect(await tela?.evaluate((elemento) => elemento.isConnected)).toBe(true);
});

// O React não recebe o clique dado dentro de uma ilha que ele não assumiu.
test('R-07: o clique em cima do aparelho chega à seção', async ({ page, abrirBancada }) => {
  await abrirBancada();
  const meio = await page.locator('.tela').first().boundingBox();
  if (!meio) throw new Error('não há tela');
  await page.mouse.click(meio.x + meio.width / 2, meio.y + meio.height / 2);
  await expect(page.getByRole('button')).toHaveText(/^1 cliques/);
});

test('R-15: o aparelho longe da tela não é montado, e a página não pula quando ele é', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  const altura = () => page.evaluate(() => document.documentElement.scrollHeight);
  const montado = (seletor: string) =>
    page
      .locator(seletor)
      .first()
      .evaluate((parte) => parte.checkVisibility({ contentVisibilityAuto: true }));
  const antes = await altura();
  expect(await montado('.tela-ia-pergunta')).toBe(true);
  expect(await montado('.tela-exemplo-produto')).toBe(false);
  await page.locator('.bancada-fim').scrollIntoViewIfNeeded();
  await expect.poll(() => montado('.tela-exemplo-produto')).toBe(true);
  expect(await altura()).toBe(antes);
});

test('R-15: a foto só é buscada perto da tela', async ({ page, abrirBancada }) => {
  const buscadas: string[] = [];
  page.on('request', (pedido) => {
    if (pedido.resourceType() === 'image') buscadas.push(new URL(pedido.url()).pathname);
  });
  await abrirBancada();
  await page.waitForLoadState('networkidle');
  expect(buscadas).toEqual([]);
  // Rola até a seção: o WebKit não rola até uma parte de uma tela que ainda não foi montada.
  await page.locator('.bancada-fim').scrollIntoViewIfNeeded();
  await expect(page.locator('.bancada-fim img')).toHaveJSProperty('naturalWidth', 420);
  expect(buscadas).toEqual(['/telas/foto-luminaria.webp']);
});

/** As cores que o navegador usa na tela do aparelho. */
const cores = (page: Page) =>
  page
    .locator('.tela')
    .first()
    .evaluate((tela) => {
      const { backgroundColor, color, colorScheme } = getComputedStyle(tela);
      return { backgroundColor, color, colorScheme };
    });

test('R-18: a tela fica clara também no tema escuro', async ({ page, abrirBancada }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await abrirBancada();
  // O tema escuro ainda não existe: as cores do site trocadas fazem o papel dele.
  await page.evaluate(() => {
    for (const cor of ['--papel', '--areia', '--tinta', '--cinza'])
      document.documentElement.style.setProperty(cor, 'red');
  });
  expect(await cores(page)).toEqual({
    backgroundColor: 'rgb(247, 242, 234)',
    color: 'rgb(27, 22, 19)',
    colorScheme: 'light',
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-15: a tela aparece pronta e do tamanho do lugar', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await expect(page.locator('.bancada-fim').getByText('Luminária')).toBeVisible();
    expect(Math.max(...(await folgas(page)))).toBeLessThan(1);
  });
});
