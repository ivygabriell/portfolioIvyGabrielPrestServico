// A página de um endereço errado, nas duas línguas (R-16).
import type { Page, Response } from '@playwright/test';
import { mirar, olho } from '../../src/movimento/contas';
import { DURACAO_DO_AVISO } from '../../src/conversa';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { abrirMenu, botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

/** O lado esquerdo e o direito de cada parte do "404", na ordem. */
const partesDoNumero = (page: Page) =>
  page.locator('.nao-encontrada-numero > *').evaluateAll((partes) =>
    partes.map((parte) => {
      const { left, right } = parte.getBoundingClientRect();
      return { left, right };
    }),
  );

const deSeguranca = (resposta: Response | null) =>
  ['content-security-policy', 'x-content-type-options', 'referrer-policy'].map(
    (nome) => resposta?.headers()[nome],
  );

/** O zero está entre os dois quatros e inteiro na tela. */
async function conferirZeroNoLugar(page: Page) {
  const [quatro, zero, ultimo] = await partesDoNumero(page);
  expect(zero?.left).toBeGreaterThanOrEqual(quatro?.right ?? Infinity);
  expect(zero?.right).toBeLessThanOrEqual(ultimo?.left ?? -Infinity);
}

/** Onde começa o desenho do olho esquerdo: muda com o olhar, e não com o piscar. */
const pontoDoOlho = (desenho: string | null) => desenho?.slice(1).split(/[ L]/, 2).map(Number);

/** O ponto do olho esquerdo agora, e o de quem olha para o botão de voltar. */
async function olhares(page: Page) {
  const bot = page.locator('.bot');
  const doBot = await bot.boundingBox();
  const doBotao = await page.locator('main a').boundingBox();
  if (!doBot || !doBotao) throw new Error('falta o bot ou o botão');
  const x = doBotao.x + doBotao.width / 2 - doBot.x - doBot.width / 2;
  const y = doBotao.y + doBotao.height / 2 - doBot.y - doBot.height / 2;
  return {
    agora: pontoDoOlho(await bot.locator('path').first().getAttribute('d')),
    noBotao: pontoDoOlho(olho(-1, mirar(x, y))),
  };
}

/** Espera as animações do estilo acabarem. A espera é no Node, e não trava com nada parado. */
const esperarEntrada = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() =>
        document.getAnimations().every(({ playState }) => playState === 'finished'),
      ),
    )
    .toBe(true);

/** Para as animações do estilo num instante, em milissegundos. */
const pararEntradaEm = (page: Page, instante: number) =>
  page.evaluate((currentTime) => {
    for (const animacao of document.getAnimations()) {
      animacao.pause();
      animacao.currentTime = currentTime;
    }
  }, instante);

for (const { inicio, outro, textos } of [
  { inicio: '/', outro: '/en/', textos: pt },
  { inicio: '/en/', outro: '/', textos: en },
]) {
  const ERRADO = `${inicio}um-endereco-qualquer/`;
  const { frase, apoio, botao } = textos.naoEncontrada;
  const cabecalho = (page: Page) => page.getByRole('banner');
  const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

  test.describe(`em ${ERRADO}`, () => {
    test('R-16: responde 404, no idioma certo, com os cabeçalhos do site', async ({
      page,
      guarda,
    }) => {
      const doInicio = await page.goto(inicio);
      const resposta = await guarda.abrir404(page, ERRADO);
      expect(deSeguranca(resposta)).toEqual(deSeguranca(doInicio));
      expect(deSeguranca(resposta)).not.toContain(undefined);
      await expect(page.locator('html')).toHaveAttribute('lang', textos.lang);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    });

    // O retrato é o que o leitor de tela recebe: sem o número.
    test('R-16: o leitor de tela lê a frase, o apoio e o link, sem o 404', async ({
      page,
      guarda,
    }) => {
      await guarda.abrir404(page, ERRADO);
      await expect(page.getByRole('main')).toMatchAriaSnapshot(`
        - main:
          - /children: equal
          - heading "${frase}" [level=1]
          - paragraph: ${apoio}
          - link "${botao}":
            - /url: ${inicio}
      `);
    });

    test('R-16: o endereço errado não aparece na página', async ({ page, guarda }) => {
      const resposta = await guarda.abrir404(page, ERRADO);
      expect(await resposta?.text()).not.toContain('um-endereco-qualquer');
      expect(await page.content()).not.toContain('um-endereco-qualquer');
    });

    test('R-16: "Voltar ao início" leva à página inicial do idioma', async ({ page, guarda }) => {
      await guarda.abrir404(page, ERRADO);
      await link(page, botao).click();
      await expect(page).toHaveURL(inicio);
    });

    test('R-16: o menu leva à seção da página inicial', async ({ page, guarda }) => {
      await guarda.abrir404(page, ERRADO);
      await abrirMenu(page);
      await link(page, textos.secoes.duvidas).click();
      await expect(page).toHaveURL(`${inicio}#duvidas`);
      await expect(page.locator('#duvidas:target')).toBeInViewport();
    });

    test('R-16: o logo leva ao início, e o idioma, ao início da outra língua', async ({
      page,
      guarda,
    }) => {
      await guarda.abrir404(page, ERRADO);
      await link(page, textos.leitor.logo).click();
      await expect(page).toHaveURL(inicio);
      await guarda.abrir404(page, `${ERRADO}#duvidas`);
      await abrirMenu(page);
      await cabecalho(page).locator('a[hreflang]:visible').click();
      await expect(page).toHaveURL(outro);
    });

    test('R-16: o bot entra uma vez, para no lugar do zero e não empurra nada', async ({
      page,
      guarda,
    }) => {
      const textosNaTela = page.locator('h1, main p, main a');
      const lugares = () =>
        textosNaTela.evaluateAll((partes) =>
          partes.map((parte) => [parte.getBoundingClientRect().x, parte.getBoundingClientRect().y]),
        );
      await guarda.abrir404(page, ERRADO);
      await page.evaluate(() => document.fonts.ready);
      // O Lighthouse para de medir antes de o bot chegar: quem confere a entrada é este teste.
      await pararEntradaEm(page, 0);
      const antes = await lugares();
      const [, bot] = await partesDoNumero(page);
      expect(bot?.left).toBeGreaterThanOrEqual(page.viewportSize()?.width ?? Infinity);
      await pararEntradaEm(page, 1100);
      expect(await lugares()).toEqual(antes);
      await page.evaluate(() => document.getAnimations().forEach((animacao) => animacao.play()));
      await esperarEntrada(page);
      await conferirZeroNoLugar(page);
      expect(await lugares()).toEqual(antes);
      await expect(page.locator('.bot')).toHaveCSS('animation-iteration-count', '1');
    });

    test('R-16: depois de entrar, o bot olha para o botão de voltar', async ({ page, guarda }) => {
      await guarda.abrir404(page, ERRADO);
      await esperarEntrada(page);
      await expect(async () => {
        // Uma tecla conta como interação: o laço não para antes de o olhar chegar.
        await page.keyboard.press('Shift');
        const { agora, noBotao } = await olhares(page);
        expect(agora?.[0]).toBeCloseTo(noBotao?.[0] ?? NaN, 0);
        expect(agora?.[1]).toBeCloseTo(noBotao?.[1] ?? NaN, 0);
      }).toPass({ timeout: 10_000 });
    });

    test('R-16: o bot tocado pula menos que nas outras cenas', async ({ page, guarda }) => {
      const altura = () =>
        page.locator('.bot').evaluate((bot) => bot.style.getPropertyValue('--altura'));
      await page.clock.install();
      await guarda.abrir404(page, ERRADO);
      // Pede um quadro de verdade: sem ele, um WebKit que acabou de abrir pode ficar parado.
      await expect(page.locator('.bot')).toBeInViewport();
      await esperarEntrada(page);
      await page.clock.pauseAt(Date.now() + 60_000);
      // O laço só anda depois de o navegador avisar que a cena está na tela.
      await expect
        .poll(async () => {
          await page.keyboard.press('Shift');
          await page.clock.runFor(50);
          return altura();
        })
        .toBe('0.0');
      await page.locator('.bot').click();
      await page.clock.runFor(200);
      // O impulso de 330 sobe 32 px; o das outras cenas, 54.
      expect(Number(await altura())).toBeGreaterThan(25);
      expect(Number(await altura())).toBeLessThan(35);
    });

    test('R-14, R-16: com movimento reduzido, o bot já está no lugar', async ({ page, guarda }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await guarda.abrir404(page, ERRADO);
      await conferirZeroNoLugar(page);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });

    test('R-14, R-16: o axe não acusa nada, nem com o menu ou o aviso', async ({
      page,
      guarda,
    }) => {
      // Só a contagem do aviso não corre: o axe não anda com o relógio parado.
      await page.addInitScript((duracao) => {
        const original = window.setTimeout.bind(window);
        const semOAviso = (acao: () => void, ms?: number) =>
          ms === duracao ? 0 : original(acao, ms);
        Object.assign(window, { setTimeout: semOAviso });
      }, DURACAO_DO_AVISO);
      await page.setViewportSize({ width: 360, height: 640 });
      await guarda.abrir404(page, ERRADO);
      await esperarEntrada(page);
      expect(await violacoesDoAxe(page)).toEqual([]);
      await botaoDoMenu(page).click();
      await expect(link(page, textos.secoes.duvidas)).toBeVisible();
      expect(await violacoesDoAxe(page)).toEqual([]);
      await page.getByRole('navigation').getByRole('button', { name: textos.comecar }).click();
      await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
      await expect(page.getByText(textos.aviso)).toBeVisible();
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-14, R-16: o bot já está no lugar, e os links funcionam', async ({ page, guarda }) => {
        await guarda.abrir404(page, ERRADO);
        await conferirZeroNoLugar(page);
        await cabecalho(page).getByRole('link', { name: textos.secoes.quem }).click();
        await expect(page).toHaveURL(`${inicio}#quem`);
        await guarda.abrir404(page, ERRADO);
        await link(page, botao).click();
        await expect(page).toHaveURL(inicio);
      });
    });
  });
}
