// Os aparelhos com telas vivas (R-07, R-15), numa página de teste que não vai para o visitante.
import type { Page } from '@playwright/test';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/bancada';

test.use({ nomeDaBancada: 'dos-aparelhos' });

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

/**
 * Os textos que não aparecem na tela do aparelho, os que passam da borda dela, que os cortaria, e as
 * telas sem nenhum texto à vista. O que está em .tela-detalhe pode sair ou ser cortado. A tela que a
 * seção escondeu inteira fica de fora.
 */
const lerTextos = (page: Page) =>
  page.locator('.tela').evaluateAll((telas) => {
    const sumidos: string[] = [];
    const cortados: string[] = [];
    const vazias: string[] = [];
    const visivel = (parte: Element | null | undefined) =>
      parte?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    for (const tela of telas.filter((parte) => visivel(parte.closest('.aparelho')))) {
      const borda = tela.getBoundingClientRect();
      const textos = document.createTreeWalker(tela, NodeFilter.SHOW_TEXT);
      let inteiros = 0;
      while (textos.nextNode()) {
        const texto = textos.currentNode;
        if (texto.parentElement?.closest('.tela-detalhe')) continue;
        const parte = document.createRange();
        parte.selectNodeContents(texto);
        const { left, right, top, bottom, width } = parte.getBoundingClientRect();
        const dentro =
          left >= borda.left - 0.5 &&
          right <= borda.right + 0.5 &&
          top >= borda.top - 0.5 &&
          bottom <= borda.bottom + 0.5;
        if (!visivel(texto.parentElement) || width === 0) sumidos.push(String(texto.nodeValue));
        else if (!dentro) cortados.push(String(texto.nodeValue));
        else inteiros += 1;
      }
      if (inteiros === 0) vazias.push(tela.className);
    }
    return { sumidos, cortados, vazias };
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
      - button "No notebook" [pressed]
      - button "No celular"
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

test('R-15: fora do detalhe, todo texto aparece inteiro na tela, de 320 a 1920 px', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  for (const width of LARGURAS) {
    await page.setViewportSize({ width, height: 800 });
    expect(await lerTextos(page), `${width} px`).toEqual({ sumidos: [], cortados: [], vazias: [] });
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
  await expect(page.locator('.bancada-botao')).toHaveText(/^1 cliques/);
  expect(await tela?.evaluate((elemento) => elemento.isConnected)).toBe(true);
});

// O React não recebe o clique dado dentro de uma ilha que ele não assumiu.
test('R-07: o clique em cima do aparelho chega à seção', async ({ page, abrirBancada }) => {
  await abrirBancada();
  const meio = await page.locator('.tela').first().boundingBox();
  if (!meio) throw new Error('não há tela');
  await page.mouse.click(meio.x + meio.width / 2, meio.y + meio.height / 2);
  await expect(page.locator('.bancada-botao')).toHaveText(/^1 cliques/);
});

test('R-07: a troca mostra a outra tela, volta, e a página não pula', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  const altura = () => page.evaluate(() => document.documentElement.scrollHeight);
  const doNotebook = page.locator('.troca').getByText('Madeira de pinho');
  const doCelular = page.locator('.troca').getByText('Remarcar');
  const antes = await altura();
  await expect(doNotebook).toBeVisible();
  await expect(doCelular).toBeHidden();
  await page.getByRole('button', { name: 'No celular' }).click();
  await expect(doCelular).toBeVisible();
  await expect(doNotebook).toBeHidden();
  expect(await altura()).toBe(antes);
  await page.getByRole('button', { name: 'No notebook' }).click();
  await expect(doNotebook).toBeVisible();
  await expect(doCelular).toBeHidden();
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
  // Só as fotos das telas: o Firefox avisa também que busca o ícone da aba.
  page.on('request', (pedido) => {
    const { pathname } = new URL(pedido.url());
    if (pathname.startsWith('/telas/')) buscadas.push(pathname);
  });
  await abrirBancada();
  await page.waitForLoadState('networkidle');
  expect(buscadas).toEqual([]);
  // Rola até a seção: o WebKit não rola até uma parte de uma tela que ainda não foi montada.
  await page.locator('.bancada-fim').scrollIntoViewIfNeeded();
  await expect(page.locator('.bancada-fim img')).toHaveJSProperty('naturalWidth', 420);
  expect(buscadas).toEqual(['/telas/foto-luminaria.webp']);
});

test('R-15: a foto de uma tela escondida na troca vem junto, quando a seção chega perto', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  const buscada = page.waitForRequest('**/telas/foto-luminaria.webp');
  await page.locator('.bancada-fim').evaluate((lugar) => {
    lugar.style.visibility = 'hidden';
    lugar.scrollIntoView();
  });
  await buscada;
});

/** As cores que o navegador usa em cada parte dos aparelhos, também nas que o CSS acrescenta. */
const cores = (page: Page) =>
  page.locator('.aparelho *').evaluateAll((partes) =>
    partes.flatMap((parte) =>
      [undefined, '::before', '::after'].map((extra) => {
        const estilo = getComputedStyle(parte, extra);
        const { backgroundColor, backgroundImage, color, borderColor, boxShadow, stroke, fill } =
          estilo;
        const usadas = [
          backgroundColor,
          backgroundImage,
          color,
          borderColor,
          boxShadow,
          stroke,
          fill,
        ];
        return `${parte.classList}${extra ?? ''} ${estilo.colorScheme}: ${usadas.join(' | ')}`;
      }),
    ),
  );

test('R-18: as telas ficam claras também no tema escuro', async ({ page, abrirBancada }) => {
  await abrirBancada();
  const noClaro = await cores(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  // O tema escuro ainda não existe: todas as cores do site, trocadas, fazem o papel dele.
  const trocadas = await page.evaluate(() => {
    const raiz = document.documentElement;
    const nomes = [...document.styleSheets]
      .flatMap((folha) => [...folha.cssRules])
      .filter((regra) => regra instanceof CSSStyleRule && raiz.matches(regra.selectorText))
      .flatMap((regra) => [...(regra as CSSStyleRule).style])
      .filter((nome) => nome.startsWith('--'))
      .filter((nome) =>
        CSS.supports('color', getComputedStyle(raiz).getPropertyValue(nome).trim()),
      );
    for (const nome of nomes) raiz.style.setProperty(nome, 'red');
    return nomes;
  });
  expect(trocadas).toEqual(expect.arrayContaining(['--papel', '--areia', '--tinta', '--cinza']));
  expect(await cores(page)).toEqual(noClaro);
  expect(noClaro.join()).toContain(' light: rgb(247, 242, 234)');
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-15: a tela aparece pronta e do tamanho do lugar', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await expect(page.locator('.bancada-fim').getByText('Luminária')).toBeVisible();
    expect(Math.max(...(await folgas(page)))).toBeLessThan(1);
  });
});
