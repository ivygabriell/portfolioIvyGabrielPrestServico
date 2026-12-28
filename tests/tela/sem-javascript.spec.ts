// A página sem JavaScript, nas duas línguas (R-04, R-14).
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { botaoDoMenu } from './apoio/menu';
import { cobertosPeloBot } from './apoio/servicos';
import { expect, test } from './apoio/tela';

test.use({ javaScriptEnabled: false });

for (const { caminho, outro, textos } of [
  { caminho: '/', outro: '/en/', textos: pt },
  { caminho: '/en/', outro: '/', textos: en },
]) {
  const { topo, secoes, servicos, quem, duvidas, orcamento } = textos;

  test.describe(`sem JavaScript, em ${caminho}`, () => {
    test('R-14: os textos das sete seções estão à vista', async ({ page }) => {
      await page.goto(caminho);
      const textosDaPagina = page.getByRole('main').locator(':is(h1, h2, p):visible');
      await expect(textosDaPagina).toHaveText([
        topo.frase.join(' '),
        topo.usos[0] ?? '',
        secoes.servicos,
        servicos.apoio,
        ...servicos.itens.flatMap(({ resumo }, i) => [topo.nomes[i] ?? '', resumo]),
        secoes.como,
        secoes.medida,
        secoes.quem,
        quem.apoio,
        secoes.duvidas,
        duvidas.apoio,
        orcamento.titulo,
        orcamento.apoio,
      ]);
    });

    test('R-08: as cinco frases aparecem abertas, com os exemplos à vista', async ({ page }) => {
      await page.goto(caminho);
      const lista = page.locator('.servicos-lista');
      await expect(lista.locator('h3:visible')).toHaveText(
        servicos.itens.map(({ frase }) => frase),
      );
      const exemplos = servicos.itens.flatMap((item) => [...item.exemplos]);
      await expect(lista.locator('li:visible')).toHaveText(exemplos);
      // Cada serviço embaixo da sua frase, e não um em cima do outro.
      const alturas = await lista
        .locator('h3, .servicos-resumo')
        .evaluateAll((partes) => partes.map((parte) => parte.getBoundingClientRect().top));
      expect(alturas).toEqual([...new Set(alturas)].sort((a, b) => a - b));
      for (const exemplo of await lista.locator('li').all())
        expect((await exemplo.boundingBox())?.height).toBeGreaterThan(15);
      expect(await cobertosPeloBot(page)).toEqual([]);
    });

    test('R-04: os links ficam à vista, sem o botão Menu, e levam à seção', async ({ page }) => {
      await page.goto(caminho);
      await expect(botaoDoMenu(page)).toBeHidden();
      const links = page.getByRole('banner').locator('nav a[href^="#"]:visible');
      await expect(links).toHaveText(Object.values(secoes));
      await links.last().click();
      await expect(page).toHaveURL(`${caminho}#duvidas`);
      await expect(page.locator('#duvidas:target')).toHaveCount(1);
    });

    test('R-05: "Pedir orçamento", que não faria nada, não aparece', async ({ page }) => {
      await page.goto(caminho);
      const botoes = page.locator('button', { hasText: textos.pedirOrcamento });
      await expect(botoes).toHaveCount(9);
      await expect(botoes.filter({ visible: true })).toHaveCount(0);
      // Nem deixa um item vazio na lista do menu. O papel só acha o item à vista.
      const itens = page.getByRole('banner').getByRole('listitem');
      await expect(itens.filter({ hasText: textos.pedirOrcamento })).toHaveCount(0);
    });

    test('R-03: o link de idioma fica à vista e leva à outra língua', async ({ page }) => {
      await page.goto(caminho);
      await page.getByRole('banner').locator('a[hreflang]:visible').click();
      await expect(page).toHaveURL(outro);
    });
  });
}
