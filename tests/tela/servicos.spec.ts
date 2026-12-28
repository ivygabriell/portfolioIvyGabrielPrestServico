// As cinco frases de Serviços no navegador, nas duas línguas (R-08, com R-05, R-06 e R-14).
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { cobertosPeloBot } from './apoio/servicos';
import { expect, test } from './apoio/tela';

const frases = (page: Page) => page.locator('#servicos h3 button');
const alturaDaSecao = (page: Page) =>
  page.locator('#servicos').evaluate((secao) => secao.getBoundingClientRect().height);
/** Os textos à vista em Serviços que passam da caixa deles, do serviço aberto ou da tela. */
const cortados = (page: Page) =>
  page.locator('#servicos').evaluate((secao) =>
    [...secao.querySelectorAll('h2, p, h3, li, button')]
      .filter((parte) => parte.checkVisibility({ visibilityProperty: true }))
      .filter((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        const { left, right, top, bottom } = texto.getBoundingClientRect();
        const caixas = [parte, parte.closest('.servicos-painel') ?? secao].map((elemento) =>
          elemento.getBoundingClientRect(),
        );
        return caixas.some(
          (caixa) =>
            left < caixa.left - 1 ||
            right > caixa.right + 1 ||
            top < caixa.top - 1 ||
            bottom > caixa.bottom + 1,
        );
      })
      .map((parte) => parte.textContent),
  );
/** Leva as transições do estilo ao fim, sem esperar. */
const terminarTransicoes = (page: Page) =>
  page.evaluate(() => document.getAnimations().forEach((animacao) => animacao.finish()));

for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  const { itens } = textos.servicos;

  test.describe(`Serviços, em ${caminho}`, () => {
    test('R-08: pelo teclado, Enter e espaço abrem uma frase e fecham a anterior', async ({
      page,
    }) => {
      await page.goto(caminho);
      await expect(page.locator('#servicos h3')).toHaveText(itens.map(({ frase }) => frase));
      await frases(page).nth(1).press('Enter');
      await expect(page.locator('#servicos [aria-expanded="true"]')).toHaveText(itens[1].frase);
      await expect(page.locator('.servicos-resumo:visible')).toHaveText(itens[1].resumo);
      await frases(page).nth(2).press('Space');
      await expect(page.locator('#servicos [aria-expanded="true"]')).toHaveText(itens[2].frase);
      await expect(page.locator('.servicos-resumo:visible')).toHaveText(itens[2].resumo);
      await expect(frases(page).nth(2)).toBeFocused();
    });

    test('R-08: a frase escolhida continua à vista quando a de cima fecha', async ({ page }) => {
      await page.clock.install();
      await page.goto(caminho);
      await page.clock.pauseAt(Date.now() + 60_000);
      // Como num navegador que não segura a rolagem sozinho: https://caniuse.com/css-overflow-anchor
      await page.evaluate(() =>
        document.styleSheets[0]?.insertRule('* { overflow-anchor: none !important; }'),
      );
      const ultima = frases(page).last();
      // No alto da tela: sem acompanhar, ela sairia por cima.
      await ultima.evaluate((frase) => scrollBy(0, frase.getBoundingClientRect().top - 90));
      await expect(ultima).toBeInViewport({ ratio: 1 });
      // O laço só anda depois que o navegador avisa, em tempo real, que a lista está na tela. Este
      // observador é mais novo que o dele: quando recebe o aviso, o laço já recebeu.
      await page.locator('.servicos-lista').evaluate(
        (lista) =>
          new Promise<void>((pronto) => {
            const observador = new IntersectionObserver((avisos) => {
              if (!avisos.at(-1)?.isIntersecting) return;
              observador.disconnect();
              pronto();
            });
            observador.observe(lista);
          }),
      );
      await ultima.click();
      await expect
        .poll(async () => {
          await terminarTransicoes(page);
          await page.clock.runFor(16);
          return (await ultima.boundingBox())?.y;
        })
        .toBeGreaterThanOrEqual(60);
      await expect(ultima).toBeInViewport({ ratio: 1 });
    });

    test('R-15: na abertura da página, nada de Serviços muda de tamanho aos poucos', async ({
      page,
    }) => {
      await page.addInitScript(() => {
        const medidas: string[] = [];
        Object.assign(window, { medidas });
        addEventListener('transitionrun', ({ propertyName }) => {
          if (/padding|grid|clip/.test(propertyName)) medidas.push(propertyName);
        });
      });
      const medidas = () =>
        page.evaluate(() => (window as unknown as { medidas: string[] }).medidas);
      // O navegador calcula a página sem estilo antes de ele chegar.
      let soltar = () => {};
      const preso = new Promise<void>((pronto) => (soltar = pronto));
      await page.route('**/*.css', async (rota) => {
        await preso;
        await rota.continue();
      });
      await page.goto(caminho, { waitUntil: 'commit' });
      await page.locator('#servicos').waitFor({ state: 'attached' });
      await alturaDaSecao(page);
      soltar();
      await expect(page.locator('.servicos-lista')).toHaveCSS('display', 'grid');
      await page.waitForLoadState();
      expect(await medidas()).toEqual([]);
      // E a escolha, sim, abre aos poucos.
      await frases(page).nth(1).click();
      await expect.poll(medidas).toContain('grid-template-rows');
    });

    test.describe('com movimento reduzido', () => {
      test.use({ contextOptions: { reducedMotion: 'reduce' } });

      test('R-08, R-06: de 320 a 1920 px, a altura não muda, nada é cortado e o bot não cobre nada', async ({
        page,
      }) => {
        await page.goto(caminho);
        for (const width of [320, 360, 414, 600, 768, 899, 900, 1024, 1280, 1920]) {
          await page.setViewportSize({ width, height: 800 });
          const alturas: number[] = [];
          for (const frase of await frases(page).all()) {
            await frase.scrollIntoViewIfNeeded();
            // Direto no elemento: o clique de verdade espera dois quadros a cada vez.
            await frase.evaluate((botao: HTMLButtonElement) => botao.click());
            await expect(frase).toHaveAttribute('aria-expanded', 'true');
            await expect(frase).toBeInViewport({ ratio: 1 });
            alturas.push(await alturaDaSecao(page));
            expect(await cobertosPeloBot(page)).toEqual([]);
            const sobra = await page
              .locator('.servicos-aberto .servicos-painel')
              .evaluate((painel) => [
                painel.scrollWidth - painel.clientWidth,
                painel.scrollHeight - painel.clientHeight,
              ]);
            expect(sobra, `${width} px`).toEqual([0, 0]);
          }
          expect(
            Math.max(...alturas) - Math.min(...alturas),
            `${width} px: ${alturas}`,
          ).toBeLessThan(0.5);
        }
      });

      // https://www.w3.org/WAI/WCAG22/Understanding/text-spacing
      test('R-14: com o texto mais espaçado, nada é cortado nem coberto', async ({ page }) => {
        await page.goto(caminho);
        await page.evaluate(() =>
          document.styleSheets[0]?.insertRule(
            '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
          ),
        );
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 800 });
          for (const frase of await frases(page).all()) {
            await frase.evaluate((botao: HTMLButtonElement) => botao.click());
            await expect(frase).toHaveAttribute('aria-expanded', 'true');
            expect(await cobertosPeloBot(page)).toEqual([]);
            expect(await cortados(page), `${width} px`).toEqual([]);
          }
        }
      });

      test('R-14: o axe não acusa nada com cada frase aberta', async ({ page }) => {
        await page.goto(caminho);
        for (const frase of await frases(page).all()) {
          await frase.click();
          await expect(frase).toHaveAttribute('aria-expanded', 'true');
          expect(await violacoesDoAxe(page)).toEqual([]);
        }
      });

      test('R-06: o bot fica em cima da frase aberta, também depois de mudar a largura', async ({
        page,
      }) => {
        await page.goto(caminho);
        await frases(page).nth(3).click();
        for (const width of [360, 1280]) {
          await page.setViewportSize({ width, height: 800 });
          const pes = await page.locator('#servicos .bot').boundingBox();
          const frase = await frases(page).nth(3).boundingBox();
          const distancia = (frase?.y ?? 0) - (pes?.y ?? 0) - (pes?.height ?? 0);
          expect(Math.abs(distancia)).toBeLessThan(2);
        }
      });
    });
  });
}
