// Os aparelhos com telas vivas (R-07, R-15), em duas páginas de teste que não vão para o visitante: a
// de todas as telas da lista e a dos exemplos do contrato.
import { globSync, readFileSync } from 'node:fs';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/bancada';
import {
  acharTelas,
  caixasDasFotos,
  cores,
  folgas,
  LARGURAS,
  lerTextos,
} from './apoio/medir-aparelhos';

test('R-15: nenhum arquivo de JavaScript do site traz uma tela', async () => {
  const arquivos = globSync('dist/assets/*.js');
  expect(arquivos.length).toBeGreaterThan(0);
  expect(await acharTelas(arquivos.map((arquivo) => readFileSync(arquivo, 'utf8')).join())).toEqual(
    [],
  );
});

for (const nomeDaBancada of ['dos-aparelhos', 'dos-exemplos'] as const) {
  test.describe(`na bancada ${nomeDaBancada}`, () => {
    test.use({ nomeDaBancada });

    test('R-14: nada nos aparelhos recebe foco, e o axe não acusa', async ({
      page,
      abrirBancada,
    }) => {
      await abrirBancada();
      const focaveis = ':is(a, button, input, select, textarea, summary, [tabindex])';
      await expect(page.locator(`.aparelho ${focaveis}`)).toHaveCount(0);
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test('R-15: o desenho encolhe com o lugar e não sai dele, de 320 a 1920 px', async ({
      page,
      abrirBancada,
    }) => {
      await abrirBancada();
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 800 });
        const medidas = await folgas(page);
        expect(medidas.length).toBeGreaterThan(0);
        expect(Math.max(...medidas), `${width} px`).toBeLessThan(1);
      }
    });

    test('R-15: todo texto aparece inteiro, menos o declarado, de 320 a 1920 px', async ({
      page,
      abrirBancada,
    }) => {
      await abrirBancada();
      for (const width of LARGURAS)
        expect(await lerTextos(page, width), `${width} px`).toEqual({
          sumidos: [],
          cortados: [],
          vazias: [],
        });
    });

    test('R-15: as telas usam a fonte do site', async ({ page, abrirBancada }) => {
      await abrirBancada();
      const fontes = await page
        .locator('.tela, .tela *')
        .evaluateAll((partes) => [
          ...new Set(partes.map((parte) => getComputedStyle(parte).fontFamily)),
        ]);
      expect(fontes).toEqual([
        await page.evaluate(() => getComputedStyle(document.body).fontFamily),
      ]);
    });

    test('R-15: o JavaScript da página não traz nenhuma tela', async ({ page, abrirBancada }) => {
      const script = page.waitForResponse('/bancada/script.js');
      await abrirBancada();
      expect(await acharTelas(await (await script).text())).toEqual([]);
    });

    test('R-15: a foto ocupa a mesma caixa antes e depois de chegar', async ({
      page,
      abrirBancada,
    }) => {
      let soltar = () => {};
      const solta = new Promise<void>((pronto) => (soltar = pronto));
      await page.route('/telas/*', async (rota) => {
        await solta;
        await rota.continue();
      });
      // As fotos estão presas, e o WebKit só termina de carregar a página com a que já aparece.
      await abrirBancada('domcontentloaded');
      const antes = await caixasDasFotos(page);
      soltar();
      await page.locator('.aparelho img').evaluateAll((fotos) =>
        Promise.all(
          (fotos as HTMLImageElement[]).map((foto) => {
            foto.loading = 'eager';
            return foto.decode();
          }),
        ),
      );
      expect(await caixasDasFotos(page)).toEqual(antes);
    });

    test('R-15: os aparelhos não vão para o papel', async ({ page, abrirBancada }) => {
      await abrirBancada();
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('.aparelho').filter({ visible: true })).toHaveCount(0);
    });

    test('R-18: as telas ficam claras no tema escuro, do aparelho e do botão', async ({
      page,
      abrirBancada,
    }) => {
      const fundo = page.locator('body');
      const [claro, escuro] = ['rgb(251, 247, 240)', 'rgb(27, 22, 19)'];
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await abrirBancada();
      await expect(fundo).toHaveCSS('background-color', claro);
      const noClaro = await cores(page);
      expect(noClaro.join()).toContain(' light: rgb(247, 242, 234)');
      await page.emulateMedia({ colorScheme: 'dark' });
      await expect(fundo).toHaveCSS('background-color', escuro);
      expect(await cores(page)).toEqual(noClaro);
      await page.emulateMedia({ colorScheme: 'light' });
      await expect(fundo).toHaveCSS('background-color', claro);
      await page.getByRole('button', { name: pt.temaEscuro }).click();
      await expect(fundo).toHaveCSS('background-color', escuro);
      expect(await cores(page)).toEqual(noClaro);
    });
  });
}

test.describe('com todas as telas da lista', () => {
  test.use({ nomeDaBancada: 'dos-aparelhos' });

  test('R-14: o leitor de tela ignora os aparelhos', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - main:
        - /children: equal
        - heading "Bancada dos aparelhos" [level=1]
        - button "0 cliques"
    `);
  });

  test('R-15: o menu e o terceiro cartão de um site somem no celular e aparecem no computador', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    const site = page.locator('.tela-pronto').first();
    const detalhes = [site.locator('.tela-pagina-menu'), site.locator('.tela-cartao').nth(2)];
    await page.setViewportSize({ width: 360, height: 640 });
    await site.scrollIntoViewIfNeeded();
    await expect(site.locator('.tela-cartao').nth(1)).toBeVisible();
    for (const detalhe of detalhes) await expect(detalhe).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const detalhe of detalhes) await expect(detalhe).toBeVisible();
  });

  test('R-07: a seção muda de estado, e a tela continua a mesma', async ({
    page,
    abrirBancada,
  }) => {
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
});

test.describe('com os exemplos do contrato', () => {
  test.use({ nomeDaBancada: 'dos-exemplos' });

  /** As fotos das telas que o navegador já pediu. Só elas: o Firefox avisa também o ícone da aba. */
  let buscadas: string[];
  test.beforeEach(async ({ page, abrirBancada }) => {
    buscadas = [];
    page.on('request', (pedido) => {
      const { pathname } = new URL(pedido.url());
      if (pathname.startsWith('/telas/')) buscadas.push(pathname);
    });
    await abrirBancada();
  });

  test('R-14: o leitor de tela ignora os aparelhos', async ({ page }) => {
    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - main:
        - /children: equal
        - heading "Bancada dos exemplos" [level=1]
        - button "No notebook" [pressed]
        - button "No celular"
    `);
  });

  test('R-15: a tela pequena perde o detalhe que não cabe', async ({ page }) => {
    const menu = page.locator('.tela-exemplo-menu');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(menu).toBeVisible();
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(menu).toBeHidden();
  });

  test('R-07: a troca mostra a outra tela, volta, e a página não pula', async ({ page }) => {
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

  test('R-15: a tela longe da janela não é montada, e a página não pula quando ela é', async ({
    page,
  }) => {
    const altura = () => page.evaluate(() => document.documentElement.scrollHeight);
    const montado = (seletor: string) =>
      page
        .locator(seletor)
        .evaluate((parte) => parte.checkVisibility({ contentVisibilityAuto: true }));
    const antes = await altura();
    expect(await montado('.troca-ia .tela-ia-pergunta')).toBe(true);
    expect(await montado('.bancada-meio .tela-ia-pergunta')).toBe(false);
    await page.locator('.bancada-meio').scrollIntoViewIfNeeded();
    await expect.poll(() => montado('.bancada-meio .tela-ia-pergunta')).toBe(true);
    expect(await altura()).toBe(antes);
  });

  test('R-15: a foto é buscada antes de a tela entrar na janela, e não na abertura', async ({
    page,
  }) => {
    await page.waitForLoadState('networkidle');
    expect(buscadas).toEqual([]);
    await page
      .locator('.bancada-fim')
      .evaluate((lugar) => scrollBy(0, lugar.getBoundingClientRect().top - innerHeight - 50));
    await expect.poll(() => buscadas).toEqual(['/telas/foto-luminaria.webp']);
    await expect(page.locator('.bancada-fim')).not.toBeInViewport();
  });

  test('R-15: a foto de uma tela escondida na troca só vem quando ela é escolhida', async ({
    page,
  }) => {
    const camada = page.locator('.bancada-fim > *');
    await camada.evaluate((parte: HTMLElement) => {
      parte.dataset.escolhida = 'false';
      parte.scrollIntoView();
    });
    // Tempo de sobra para um pedido que não deveria sair.
    await page.waitForTimeout(500);
    expect(buscadas).toEqual([]);
    await camada.evaluate((parte: HTMLElement) => (parte.dataset.escolhida = 'true'));
    await expect(page.locator('.bancada-fim img')).toHaveJSProperty('naturalWidth', 420);
    await expect(page.getByText('Luminária')).toBeVisible();
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false, nomeDaBancada: 'dos-exemplos' });

  test('R-15: a tela aparece pronta e do tamanho do lugar', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await expect(page.locator('.bancada-fim').getByText('Luminária')).toBeVisible();
    expect(Math.max(...(await folgas(page)))).toBeLessThan(1);
  });
});
