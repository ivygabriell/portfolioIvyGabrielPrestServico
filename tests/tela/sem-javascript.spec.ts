// A página sem JavaScript, nas duas línguas (R-04, R-14).
import { globSync, readFileSync } from 'node:fs';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { errosDosLugares, lugaresDe } from './apoio/acoes';
import { botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

test.use({ javaScriptEnabled: false });

/**
 * O que uma seção esconde de propósito sem JavaScript. Ela declara na pasta dela, em
 * escondido-sem-javascript.json, cada seletor com o motivo: { ".secao-parte": "por quê" }.
 */
const ESCONDIDOS_DE_PROPOSITO = globSync('src/secoes/*/escondido-sem-javascript.json').flatMap(
  (arquivo) => Object.keys(JSON.parse(readFileSync(arquivo, 'utf8')) as Record<string, string>),
);

for (const { caminho, outro, textos } of [
  { caminho: '/', outro: '/en/', textos: pt },
  { caminho: '/en/', outro: '/', textos: en },
]) {
  const { topo, secoes, ia, quem, orcamento } = textos;

  test.describe(`sem JavaScript, em ${caminho}`, () => {
    test('R-14: as nove seções estão na página, cada uma com o título dela', async ({ page }) => {
      await page.goto(caminho);
      const titulos = page.locator('main > section').locator(':is(h1, h2):visible');
      await expect(titulos).toHaveText([
        // A do leitor de tela e a que se vê.
        `${topo.frase.join(' ')} ${topo.frase.join(' ')}`,
        secoes.servicos,
        ia.titulo,
        secoes.como,
        secoes.medida,
        secoes.trabalhos,
        quem.titulo,
        secoes.duvidas,
        orcamento.titulo,
      ]);
    });

    test('R-14: todo título e todo parágrafo das seções está à vista', async ({ page }) => {
      await page.goto(caminho);
      const escondidos = await page.locator('main :is(h1, h2, h3, p)').evaluateAll(
        (partes, excecoes) =>
          partes
            .filter((parte) => !excecoes.some((seletor) => parte.closest(seletor)))
            .filter((parte) => {
              const { width, height } = parte.getBoundingClientRect();
              const pintada = parte.checkVisibility({
                opacityProperty: true,
                visibilityProperty: true,
              });
              return !pintada || width === 0 || height === 0;
            })
            .map((parte) => parte.textContent),
        ESCONDIDOS_DE_PROPOSITO,
      );
      expect(escondidos).toEqual([]);
    });

    test('R-04: os links ficam à vista, sem o botão Menu, e levam à seção', async ({ page }) => {
      await page.goto(caminho);
      await expect(botaoDoMenu(page)).toBeHidden();
      const links = page.getByRole('banner').locator('nav a[href^="#"]:visible');
      await expect(links).toHaveText(Object.values(secoes));
      // Sem animação: já estão no lugar.
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      await links.last().click();
      await expect(page).toHaveURL(`${caminho}#duvidas`);
      await expect(page.locator('#duvidas:target')).toHaveCount(1);
    });

    test('R-05: sem o número, a ação, que não faria nada, não aparece', async ({ page }) => {
      await page.goto(caminho);
      const botoes = page.locator('button', { hasText: textos.comecar });
      const lugares = await botoes.evaluateAll(lugaresDe);
      const hoje = ['menu', 'cabecalho', 'topo', 'orcamento'];
      expect(errosDosLugares(lugares, hoje)).toEqual([]);
      await expect(botoes.filter({ visible: true })).toHaveCount(0);
      await expect(page.locator('button', { hasText: 'WhatsApp' })).toBeHidden();
      // Nem deixa um item vazio na lista do menu. O papel só acha o item à vista.
      const itens = page.getByRole('banner').getByRole('listitem');
      await expect(itens.filter({ hasText: textos.comecar })).toHaveCount(0);
    });

    test('R-03: o link de idioma fica à vista e leva à outra língua', async ({ page }) => {
      await page.goto(caminho);
      await page.getByRole('banner').locator('a[hreflang]:visible').click();
      await expect(page).toHaveURL(outro);
    });
  });
}
