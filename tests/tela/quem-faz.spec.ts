// Quem faz no navegador, nas duas línguas (R-11): as escolhas, a passagem, a imagem e o bot.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/tela';

const CORES = ['rgb(45, 79, 209)', 'rgb(240, 179, 35)', 'rgb(242, 74, 29)', 'rgb(30, 122, 87)'];

const secao = (page: Page) => page.locator('#quem');
const verbo = (page: Page, name: string) => secao(page).getByRole('button', { name, exact: true });
const frases = (page: Page) => page.locator('.quem-verbos p:visible');
const ativo = (page: Page) => page.locator('.quem-verbos [aria-pressed="true"]');

/**
 * Adianta o relógio parado, aos poucos, até a passagem chegar ao verbo. O aviso de que o painel está
 * na tela vem do navegador, no tempo de verdade.
 */
const passarAte = (page: Page, nome: string) =>
  expect
    .poll(
      async () => {
        await page.clock.runFor(100);
        return ativo(page).textContent();
      },
      { intervals: [50], timeout: 15_000 },
    )
    .toBe(nome);

/** Onde está cada parte da seção, em décimos de pixel. */
const lugares = (page: Page, partes = '#quem, #quem *') =>
  page.locator(partes).evaluateAll((elementos) =>
    elementos.map((elemento) => {
      const { x, y, width, height } = elemento.getBoundingClientRect();
      return [x, y + scrollY, width, height].map((medida) => Math.round(medida * 10));
    }),
  );

/** Os textos e botões da seção que o bot cobre, e se ele sai do painel ou não pisa no objeto. */
const errosDoBot = (page: Page) =>
  page.evaluate(() => {
    const caixa = (seletor: string) => {
      const elemento = document.querySelector(seletor);
      if (!elemento) throw new Error(`não há ${seletor}`);
      return elemento.getBoundingClientRect();
    };
    const bot = caixa('.quem-painel .bot svg');
    const painel = caixa('.quem-painel');
    const objeto = caixa('.quem-objeto-ativo');
    const cobertos = [...document.querySelectorAll('#quem :is(h2, p, button)')].filter((parte) => {
      const texto = document.createRange();
      texto.selectNodeContents(parte);
      return [parte.getBoundingClientRect(), ...texto.getClientRects()].some(
        ({ left, right, top, bottom }) =>
          left < bot.right && right > bot.left && top < bot.bottom && bottom > bot.top,
      );
    });
    const meio = Math.abs(bot.x + bot.width / 2 - objeto.x - objeto.width / 2);
    return [
      ...cobertos.map(({ textContent }) => `cobre ${textContent}`),
      ...(bot.top < painel.top || bot.right > painel.right ? ['sai do painel'] : []),
      ...(meio > 1 || Math.abs(bot.bottom - objeto.top - 2) > 1 ? ['não pisa no objeto'] : []),
    ].map((erro) => `${innerWidth} px: ${erro}`);
  });

/** Os textos à vista na seção que saem da tela ou da própria caixa, ou que cobrem outra parte. */
const textosSemEspaco = (page: Page) =>
  page.evaluate(() => {
    const partes = [...document.querySelectorAll('#quem :is(h2, p, button)')]
      .filter((parte) => parte.checkVisibility({ visibilityProperty: true }))
      .map((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        return {
          nome: parte.textContent,
          caixa: parte.getBoundingClientRect(),
          texto: texto.getBoundingClientRect(),
          foraDoPainel: !parte.closest('.quem-painel'),
        };
      });
    const painel = document.querySelector('.quem-painel')?.getBoundingClientRect();
    const cobre = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    return partes.flatMap(({ nome, caixa, texto, foraDoPainel }) => {
      const cabe = texto.left >= caixa.left - 1 && texto.right <= caixa.right + 1;
      const cobertos = partes.filter((outra) => outra.caixa !== caixa && cobre(texto, outra.caixa));
      return [
        ...(cabe && texto.left >= 0 && texto.right <= innerWidth ? [] : ['não cabe']),
        ...cobertos.map((outra) => `cobre ${outra.nome}`),
        ...(foraDoPainel && painel && cobre(texto, painel) ? ['cobre o painel'] : []),
      ].map((erro) => `${innerWidth} px: ${nome} ${erro}`);
    });
  });

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  const { passos, foto } = textos.quem;

  test.describe(`Quem faz, em ${caminho}`, () => {
    test.describe('com movimento reduzido', () => {
      test.use({ contextOptions: { reducedMotion: 'reduce' } });

      test('R-11, R-14: cada verbo, pelo teclado, mostra só a frase, a cor e o objeto dele', async ({
        page,
      }) => {
        await page.goto(caminho);
        for (const [i, { nome, texto }] of passos.entries()) {
          await verbo(page, nome).press(i % 2 === 0 ? 'Enter' : 'Space');
          await expect(ativo(page)).toHaveText([nome]);
          await expect(frases(page)).toHaveText([texto]);
          await expect(page.locator('.quem-painel')).toHaveCSS('background-color', CORES[i] ?? '');
          const opacidades = await page
            .locator('.quem-objeto')
            .evaluateAll((objetos) => objetos.map((objeto) => getComputedStyle(objeto).opacity));
          expect(opacidades).toEqual(passos.map((_, k) => (k === i ? '1' : '0')));
          expect(await violacoesDoAxe(page)).toEqual([]);
        }
      });

      test('R-06, R-15: de 320 a 1920 px, o bot pisa no objeto e não cobre texto nem botão', async ({
        page,
      }) => {
        await page.goto(caminho);
        const erros: string[] = [];
        for (const width of [320, 360, 768, 899, 900, 1280, 1920]) {
          await page.setViewportSize({ width, height: 720 });
          for (const { nome } of passos) {
            await verbo(page, nome).press('Enter');
            erros.push(...(await errosDoBot(page)));
          }
        }
        expect(erros).toEqual([]);
      });

      test('R-14: com mais espaço entre letras, palavras e linhas, nenhum texto é cortado nem coberto', async ({
        page,
      }) => {
        await page.goto(caminho);
        // O espaçamento da WCAG 1.4.12. Entra pela folha que já existe, porque a CSP recusa outra.
        await page.evaluate(() =>
          document.styleSheets[0]?.insertRule(
            '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }',
          ),
        );
        await expect(verbo(page, passos[0].nome)).toHaveCSS('word-spacing', /^[1-9]/);
        const erros: string[] = [];
        for (const width of [320, 900, 1280]) {
          await page.setViewportSize({ width, height: 720 });
          for (const { nome } of passos) {
            await verbo(page, nome).press('Enter');
            erros.push(...(await textosSemEspaco(page)), ...(await errosDoBot(page)));
          }
        }
        expect(erros).toEqual([]);
      });

      test('R-15: a frase mais longa cabe, e trocar de verbo não mexe no botão', async ({
        page,
      }) => {
        await page.goto(caminho);
        const fixas = '#quem > .botao, .quem-painel, #duvidas';
        for (const [width, height] of [
          [320, 640],
          [1280, 720],
          [900, 360],
        ] as const) {
          await page.setViewportSize({ width, height });
          await verbo(page, passos[0].nome).press('Enter');
          const antes = await lugares(page, fixas);
          await verbo(page, passos[3].nome).press('Enter');
          expect(await lugares(page, fixas)).toEqual(antes);
          const daFrase = await frases(page).boundingBox();
          const doBotao = await page.locator('#quem > .botao').boundingBox();
          const altura = await frases(page).evaluate((frase) => frase.scrollHeight);
          expect((daFrase?.y ?? 0) + altura).toBeLessThanOrEqual(doBotao?.y ?? 0);
          // Numa tela larga e baixa, a letra dos verbos para de encolher.
          const doVerbo = await verbo(page, passos[3].nome).boundingBox();
          expect(doVerbo?.height).toBeGreaterThanOrEqual(44);
          // Toda frase aparece no mesmo lugar, embaixo do último verbo.
          const fimDosVerbos = (doVerbo?.y ?? Infinity) + (doVerbo?.height ?? 0);
          const alturas = await page
            .locator('.quem-verbos p')
            .evaluateAll((todas) => todas.map((frase) => frase.getBoundingClientRect().y));
          expect(new Set(alturas).size).toBe(1);
          expect(alturas[0]).toBeGreaterThanOrEqual(fimDosVerbos);
        }
      });
    });

    test('R-11: a imagem tem descrição e não mexe em nada ao chegar, nem de outra proporção', async ({
      page,
    }) => {
      let soltar = () => {};
      const presa = new Promise<void>((pronto) => (soltar = pronto));
      await page.route('**/silhueta.svg', async (rota) => {
        await presa;
        await rota.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="900"/>',
        });
      });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho, { waitUntil: 'commit' });
      await page.waitForFunction(() => document.fonts.status === 'loaded' && document.fonts.size);
      const daFoto = secao(page).getByRole('img', { name: foto, exact: true });
      const largura = () => daFoto.evaluate((img: HTMLImageElement) => img.naturalWidth);
      await daFoto.scrollIntoViewIfNeeded();
      const antes = await lugares(page);
      expect(await largura()).toBe(0);
      soltar();
      await expect.poll(largura).toBe(400);
      expect(await lugares(page)).toEqual(antes);
    });

    test('R-11: passa uma vez pelos quatro e para no primeiro, sem pedir mais quadros', async ({
      page,
    }) => {
      await page.clock.install();
      await page.goto(caminho);
      await page.clock.pauseAt(Date.now() + 60_000);
      await page.locator('.quem-painel').scrollIntoViewIfNeeded();
      await passarAte(page, passos[1].nome);
      await page.clock.runFor(1900);
      await expect(ativo(page)).toHaveText([passos[2].nome]);
      await page.clock.runFor(1900);
      await expect(ativo(page)).toHaveText([passos[3].nome]);
      await page.clock.runFor(1900);
      await expect(ativo(page)).toHaveText([passos[0].nome]);
      await page.clock.runFor(20_000);
      await expect(ativo(page)).toHaveText([passos[0].nome]);
      await page.evaluate(() => {
        window.requestAnimationFrame = () => {
          throw new Error('pediu um quadro parado');
        };
      });
      await page.clock.runFor(2000);
      // O objeto chega com uma transição do estilo, que não segue o relógio parado.
      await expect.poll(() => errosDoBot(page)).toEqual([]);
    });

    test('R-11: o verbo que desliza até o mouse parado não corta a passagem', async ({ page }) => {
      await page.clock.install();
      await page.goto(caminho);
      await page.clock.pauseAt(Date.now() + 60_000);
      const segundo = verbo(page, passos[1].nome);
      await segundo.scrollIntoViewIfNeeded();
      const caixa = await segundo.boundingBox();
      if (!caixa) throw new Error('o segundo verbo não está na tela');
      const x = caixa.x + caixa.width + 10;
      const y = caixa.y + caixa.height / 2;
      await page.mouse.move(x, y);
      await passarAte(page, passos[1].nome);
      // O deslize é uma transição do estilo, no relógio de verdade.
      await expect
        .poll(() =>
          page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.textContent, [
            x,
            y,
          ] as const),
        )
        .toBe(passos[1].nome);
      await passarAte(page, passos[2].nome);
    });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-11, R-14: as quatro frases aparecem, cada uma embaixo do seu verbo', async ({
        page,
      }) => {
        await page.goto(caminho);
        await expect(page.locator('.quem-verbos :is(button, p):visible')).toHaveText(
          passos.flatMap(({ nome, texto }) => [nome, texto]),
        );
        const alturas = (await lugares(page, '.quem-verbos :is(button, p)')).map(([, y = 0]) => y);
        expect(alturas).toEqual(alturas.toSorted((a, b) => a - b));
        expect(await errosDoBot(page)).toEqual([]);
      });
    });
  });
}
