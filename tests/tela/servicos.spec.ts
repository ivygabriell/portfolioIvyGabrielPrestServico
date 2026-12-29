// As onze frases de Serviços no navegador, nas duas línguas (R-08, com R-05, R-06, R-14 e R-21).
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { expect, test } from './apoio/tela';

const frases = (page: Page) => page.locator('#servicos h3 button');

/** Espera o React ligar a página: antes disso, o clique não abre nada. */
const esperarReact = (page: Page) =>
  page.waitForFunction(() =>
    Object.keys(document.body).some((chave) => chave.startsWith('__react')),
  );

/** Abre a frase e guarda, a cada quadro até a troca acabar, a distância dela ao alto da tela. */
const alturasNaTroca = (page: Page, qual: number) =>
  frases(page)
    .nth(qual)
    .evaluate(async (botao: HTMLButtonElement) => {
      const alturas: number[] = [];
      const inicio = performance.now();
      botao.click();
      while (performance.now() - inicio < 900) {
        await new Promise((pronto) => requestAnimationFrame(pronto));
        alturas.push(Math.round(botao.getBoundingClientRect().top));
      }
      return alturas;
    });

for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  test.describe(`Serviços, em ${caminho}`, () => {
    for (const [onde, distancia] of [
      ['no alto', 90],
      ['no meio', 300],
    ] as const) {
      test(`R-08: a frase escolhida ${onde} da tela continua nela durante a troca inteira`, async ({
        page,
      }) => {
        await page.goto(caminho);
        await esperarReact(page);
        const ultima = frases(page).last();
        await expect(ultima).toHaveText(textos.servicos.itens[10].frase);
        await ultima.evaluate(
          (botao, ate) => scrollBy({ top: botao.getBoundingClientRect().top - ate }),
          distancia,
        );
        await page.evaluate(() => new Promise((pronto) => setTimeout(pronto, 700)));
        const alturas = await alturasNaTroca(page, 10);
        // Ela só sobe, até deixar lugar para o bot, e não volta a descer.
        expect(Math.min(...alturas), `${alturas}`).toBeGreaterThanOrEqual(0);
        expect(Math.max(...alturas), `${alturas}`).toBeLessThanOrEqual(distancia + 2);
        expect(alturas.at(-1), `${alturas}`).toBeGreaterThanOrEqual(68);
        expect(alturas.at(-1), `${alturas}`).toBeLessThanOrEqual(Math.max(72, distancia));
      });
    }
  });
}
