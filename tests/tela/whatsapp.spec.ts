// "Vamos começar" com o número: o link da conversa, nas duas línguas (R-05). O número é falso.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { errosDosLugares, lugaresDe } from './apoio/acoes';
import { violacoesDoAxe } from './apoio/axe';
import { NUMERO, expect, test } from './apoio/com-numero';
import { abrirMenu, botaoDoMenu } from './apoio/menu';

const CONVERSA = ['https://wa.me', NUMERO].join('/');

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  const vamos = (page: Page) => page.getByRole('link', { name: textos.comecar, exact: true });
  const doRodape = (page: Page) => page.getByRole('link', { name: 'WhatsApp', exact: true });

  /** O número e a mensagem de cada link à vista. */
  const destinos = (page: Page) =>
    vamos(page)
      .or(doRodape(page))
      .evaluateAll((links) =>
        links
          .map((link) => new URL((link as HTMLAnchorElement).href))
          .map(({ origin, pathname, searchParams }) => [
            `${origin}${pathname}`,
            searchParams.get('text'),
          ]),
      );

  /** Rola até a placa da Chamada final e espera os bots a trazerem: antes disso, não se vê o botão. */
  async function esperarPlaca(page: Page) {
    const cena = page.locator('.chamada-cena');
    await expect(cena).toHaveAttribute('data-placa', 'fora');
    await cena.scrollIntoViewIfNeeded();
    await expect(cena).not.toHaveAttribute('data-placa');
  }

  /** Aciona o link com o WhatsApp de mentira e devolve o endereço que a outra aba abriu. */
  async function abrirConversa(page: Page, acionar: () => Promise<void>) {
    await page.context().route('https://wa.me/**', (rota) => rota.fulfill({ body: 'conversa' }));
    const aba = page.context().waitForEvent('page');
    await acionar();
    const conversa = await aba;
    await conversa.waitForURL('https://wa.me/**');
    const { searchParams } = new URL(conversa.url());
    const temAbertura = await conversa.evaluate(() => window.opener !== null);
    await conversa.close();
    return { mensagem: searchParams.get('text'), temAbertura };
  }

  test.describe(`com o número, em ${caminho}`, () => {
    test('R-05: toda ação à vista leva à conversa, na língua da página', async ({ page }) => {
      await page.goto(caminho);
      const noCabecalho = (await botaoDoMenu(page).isVisible()) ? [] : ['cabecalho'];
      const lugares = await vamos(page).or(doRodape(page)).evaluateAll(lugaresDe);
      const hoje = [...noCabecalho, 'topo', 'orcamento', 'rodape'];
      expect(errosDosLugares(lugares, hoje)).toEqual([]);
      expect(await destinos(page)).toEqual(lugares.map(() => [CONVERSA, textos.mensagem]));
    });

    test('R-05: o toque abre a conversa em outra aba, e a página fica onde estava', async ({
      page,
      guarda,
    }) => {
      await page.goto(caminho);
      await esperarPlaca(page);
      const conversa = await abrirConversa(page, () => vamos(page).last().click());
      expect(conversa).toEqual({ mensagem: textos.mensagem, temAbertura: false });
      await expect(page).toHaveURL(caminho);
      await expect(page.getByRole('status')).toHaveText('');
      // O único aviso da guarda é o pedido ao WhatsApp, feito pelo toque.
      expect(await guarda.recolher()).toEqual([expect.stringContaining('outro domínio: ')]);
    });

    test('R-04, R-05: no menu do celular, a ação abre a conversa e fecha o menu', async ({
      page,
      guarda,
    }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await page.goto(caminho);
      await abrirMenu(page);
      const doMenu = page.getByRole('navigation').locator(vamos(page));
      const { mensagem } = await abrirConversa(page, () => doMenu.click());
      expect(mensagem).toBe(textos.mensagem);
      await expect(doMenu).toBeHidden();
      expect(await guarda.recolher()).toEqual([expect.stringContaining('outro domínio: ')]);
    });

    // O link do menu herdava o estilo dos outros links do menu, e perdia o fundo.
    test('R-05: a ação do menu tem a mesma aparência da do topo', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await page.goto(caminho);
      await abrirMenu(page);
      const aparencia = await vamos(page).evaluateAll((links) =>
        links.map((link) => {
          const { backgroundColor, backgroundImage, display, fontSize, height } =
            getComputedStyle(link);
          return { backgroundColor, backgroundImage, display, fontSize, height };
        }),
      );
      const [doMenu, doTopo] = aparencia;
      expect(doMenu).toEqual(doTopo);
      expect(doMenu?.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    });

    test('R-05, R-16: a página não encontrada tem a ação', async ({ page, guarda }) => {
      await guarda.abrir404(page, `${caminho}nao-existe/`);
      await abrirMenu(page);
      expect(await destinos(page)).toEqual([[CONVERSA, textos.mensagem]]);
    });

    // Uma medida da página inteira por teste: cada seção nova a deixa mais demorada.
    test('R-14: o axe não acusa nada', async ({ page }) => {
      await page.goto(caminho);
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test('R-14: o axe não acusa nada com o menu aberto', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await page.goto(caminho);
      await abrirMenu(page);
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test('R-14, R-15: a 320 px, cada botão cabe na tela, com 44 px de altura', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(caminho);
      await abrirMenu(page);
      const lugares = await vamos(page).evaluateAll(lugaresDe);
      expect(errosDosLugares(lugares, ['menu', 'topo', 'orcamento'])).toEqual([]);
      for (const botao of await vamos(page).all()) {
        const { x = -1, width = 999, height = 0 } = (await botao.boundingBox()) ?? {};
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + width).toBeLessThanOrEqual(320);
        expect(height).toBeGreaterThanOrEqual(44);
      }
    });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });

      test('R-05: toda ação aparece, cabe na tela e leva à conversa', async ({ page }) => {
        await page.goto(caminho);
        const acoes = vamos(page).or(doRodape(page));
        const lugares = await acoes.evaluateAll(lugaresDe);
        expect(errosDosLugares(lugares, ['menu', 'topo', 'orcamento', 'rodape'])).toEqual([]);
        for (const acao of await acoes.all()) {
          await expect(acao).toHaveAttribute('href', new RegExp(`^${CONVERSA}\\?text=`));
          const { x = -1, width = 999 } = (await acao.boundingBox()) ?? {};
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x + width).toBeLessThanOrEqual(320);
        }
      });
    });
  });
}
