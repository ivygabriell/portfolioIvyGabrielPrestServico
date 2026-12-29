// A página sem JavaScript, nas duas línguas (R-04, R-14).
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

test.use({ javaScriptEnabled: false });

for (const { caminho, outro, textos } of [
  { caminho: '/', outro: '/en/', textos: pt },
  { caminho: '/en/', outro: '/', textos: en },
]) {
  const { topo, secoes, servicos, ia, quem, duvidas, orcamento } = textos;

  test.describe(`sem JavaScript, em ${caminho}`, () => {
    test('R-14: os textos das nove seções estão à vista', async ({ page }) => {
      await page.goto(caminho);
      const textosDaPagina = page.getByRole('main').locator(':is(h1, h2, p):visible');
      await expect(textosDaPagina).toHaveText([
        topo.frase.join(' '),
        topo.usos[0] ?? '',
        textos.linhaDoTopo,
        secoes.servicos,
        servicos.apoio,
        ia.rotulo,
        secoes.como,
        secoes.medida,
        secoes.trabalhos,
        secoes.quem,
        quem.apoio,
        secoes.duvidas,
        duvidas.apoio,
        orcamento.titulo,
        orcamento.apoio,
        textos.linhaDaChamada,
      ]);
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
      await expect(botoes).toHaveCount(4);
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
