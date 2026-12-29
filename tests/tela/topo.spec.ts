// O topo no navegador (R-07): a troca, as medidas, o bot e o leitor de tela, nas duas línguas.
import type { Page } from '@playwright/test';
import { mirar, olho } from '../../src/movimento/contas';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/tela';

const LARGURAS = [320, 360, 768, 900, 1024, 1280, 1920];
const CORES = [
  'rgb(45, 79, 209)',
  'rgb(240, 179, 35)',
  'rgb(242, 74, 29)',
  'rgb(30, 122, 87)',
  'rgb(27, 22, 19)',
];

const botao = (page: Page, name: string) =>
  page.locator('.topo').getByRole('button', { name, exact: true });
const semMovimento = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });
const animacoes = (page: Page) => page.evaluate(() => document.getAnimations().length);

/** Onde está cada parte que não pode andar, e a altura da página. */
const lugares = (page: Page) =>
  page.evaluate(() => {
    const partes = '.topo-linha, .topo-uso, .topo button, .topo-disco, #servicos';
    return [...document.querySelectorAll(partes)]
      .map((parte) => parte.getBoundingClientRect())
      .map(({ x, y }) => [Math.round(x), Math.round(y)])
      .concat([[0, document.body.scrollHeight]]);
  });

/** Os textos e botões que o bot cobre e as partes do topo que passam da coluna ou se cruzam. */
const cobertos = (page: Page) =>
  page.evaluate(() => {
    const cruza = (a: DOMRect, b: DOMRect) =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const daTela = (seletor: string) => [...document.querySelectorAll(seletor)];
    const bot = daTela('.topo .bot svg').map((parte) => parte.getBoundingClientRect());
    const disco = daTela('.topo-disco').map((parte) => parte.getBoundingClientRect());
    return daTela(
      '.topo-linha, .topo-palavra, .topo-uso, .topo button, header a, header button, #servicos h2',
    )
      .filter((parte) => parte.checkVisibility())
      .filter((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        const caixas = [texto.getBoundingClientRect()];
        if (parte.matches('button, .topo-palavra')) caixas.push(parte.getBoundingClientRect());
        return caixas.some((caixa) => [...bot, ...disco].some((outra) => cruza(caixa, outra)));
      })
      .map((parte) => `${innerWidth} px: ${parte.textContent}`);
  });

/** As partes do topo que passam da borda da tela. */
const foraDaTela = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.topo *')]
      .filter((parte) => {
        const { left, right } = parte.getBoundingClientRect();
        return left < 0 || right > document.documentElement.clientWidth + 0.5;
      })
      .map((parte) => `${innerWidth} px: ${parte.className} passa da borda`),
  );

/** O espaçamento que a WCAG 1.4.12 manda aguentar. A CSP não deixa pôr um <style>. */
const espacar = (page: Page) =>
  page.evaluate(() => {
    const regra = `line-height: 1.5 !important; letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important`;
    document.styleSheets[0]?.insertRule(`* { ${regra} }`);
  });

/** Os textos à vista do topo que passam da tela, cruzam o disco ou são cortados pela pílula. */
const cortados = (page: Page) =>
  page.evaluate(() => {
    const caixaDe = (parte: Element | null) => (parte ?? document.body).getBoundingClientRect();
    const pilula = caixaDe(document.querySelector('.topo-palavra'));
    const entra = caixaDe(document.querySelector('.topo-entra'));
    const disco = caixaDe(document.querySelector('.topo-disco'));
    const textos = '.topo-linha, .topo-entra, .topo-uso, .topo button';
    const achados = [...document.querySelectorAll(textos)].flatMap((parte) => {
      const texto = document.createRange();
      texto.selectNodeContents(parte);
      const { left, right, top, bottom } = texto.getBoundingClientRect();
      const naPilula = parte.matches('.topo-entra');
      const problemas = {
        'passa da tela': left < 0 || right > document.documentElement.clientWidth,
        'cruza o disco':
          left < disco.right && right > disco.left && top < disco.bottom && bottom > disco.top,
        'passa da pílula': naPilula && (left < pilula.left || right > pilula.right),
      };
      return Object.entries(problemas)
        .filter(([, tem]) => tem)
        .map(([problema]) => `${parte.textContent} ${problema}`);
    });
    for (const palavra of document.querySelectorAll('.topo-entra .topo-grupo'))
      if (palavra.getClientRects().length > 1)
        achados.push(`${palavra.textContent} partida ao meio`);
    // Na vertical conta a linha, e não a letra, que é mais alta que a pílula também sem espaçamento.
    if (entra.top < pilula.top - 0.5 || entra.bottom > pilula.bottom + 0.5)
      achados.push('a pílula corta a linha');
    return achados;
  });

for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  const servicos = Object.values(textos.topo.servicos);
  const nomes = servicos.map(({ nome }) => nome);
  const [, , , automacao] = nomes as [string, string, string, string];

  test.describe(`em ${caminho}`, () => {
    test('R-07: cada escolha troca a cor da palavra, do disco, do botão e do bot', async ({
      page,
    }) => {
      await semMovimento(page);
      await page.goto(caminho);
      for (const [i, nome] of nomes.entries()) {
        const cor = CORES[i] ?? '';
        await botao(page, nome).click();
        await expect(page.locator('.topo-entra')).toHaveText(servicos[i]?.palavra ?? '');
        await expect(page.locator('.topo-palavra')).toHaveCSS('background-color', cor);
        await expect(page.locator('.topo-disco')).toHaveCSS('background-color', cor);
        await expect(botao(page, nome)).toHaveCSS('background-color', cor);
        await expect(page.locator('.topo .bot circle')).toHaveCSS('fill', cor);
      }
    });

    test('R-07, R-14: o leitor de tela lê a frase completa uma vez só, em toda escolha', async ({
      page,
    }) => {
      await page.goto(caminho);
      for (const { nome, uso } of servicos) {
        await botao(page, nome).click();
        const marcar = (outro: string) => (outro === nome ? ' [pressed]' : '');
        await expect(page.locator('.topo')).toMatchAriaSnapshot(`
          - /children: equal
          - heading "${textos.descricao}" [level=1]
          - paragraph: ${uso}
          - button "${textos.pedirOrcamento}"
          - group "${textos.leitor.escolha}":
            - /children: equal
${nomes.map((outro) => `            - button "${outro}"${marcar(outro)}`).join('\n')}
        `);
      }
    });

    test('R-07, R-14: o teclado escolhe com Enter e com Espaço', async ({ page }) => {
      await page.goto(caminho);
      await botao(page, automacao).focus();
      await page.keyboard.press('Enter');
      await expect(botao(page, automacao)).toHaveAttribute('aria-pressed', 'true');
      await botao(page, nomes[1] ?? '').focus();
      await page.keyboard.press('Space');
      await expect(botao(page, nomes[1] ?? '')).toHaveAttribute('aria-pressed', 'true');
    });

    test('R-07: nenhuma escolha empurra o resto da página, em nenhuma largura', async ({
      page,
    }) => {
      await semMovimento(page);
      await page.goto(caminho);
      await page.evaluate(() => document.fonts.ready);
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 800 });
        await botao(page, nomes[0] ?? '').dispatchEvent('click');
        const antes = await lugares(page);
        for (const nome of nomes) {
          await botao(page, nome).dispatchEvent('click');
          await expect(botao(page, nome)).toHaveAttribute('aria-pressed', 'true');
          expect(await lugares(page), `${nome}, a ${width} px`).toEqual(antes);
        }
      }
    });

    test('R-07: a frase, o apoio, "Pedir orçamento" e os botões descem nessa ordem', async ({
      page,
    }) => {
      await page.goto(caminho);
      const partes = page.locator('.topo h1, .topo-uso, .topo > .botao, .topo-escolha');
      const saltos = await partes.evaluateAll((lista) =>
        lista.slice(1).map((parte, i) => {
          const deCima = lista[i]?.getBoundingClientRect().bottom ?? Infinity;
          return parte.getBoundingClientRect().top - deCima;
        }),
      );
      expect(saltos).toHaveLength(3);
      expect(Math.min(...saltos)).toBeGreaterThan(10);
    });

    for (const width of LARGURAS)
      test(`R-06, R-15: a ${width} px, o bot e o disco não cobrem nada, em toda escolha`, async ({
        page,
      }) => {
        await semMovimento(page);
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        const achados: string[] = [];
        for (const height of [640, 800, 1080]) {
          await page.setViewportSize({ width, height });
          for (const nome of nomes) {
            await botao(page, nome).dispatchEvent('click');
            await expect(botao(page, nome)).toHaveAttribute('aria-pressed', 'true');
            achados.push(...(await cobertos(page)), ...(await foraDaTela(page)));
          }
        }
        expect(achados).toEqual([]);
      });

    for (const width of [320, 1280, 1920])
      test(`R-14: a ${width} px, com o texto espaçado, nada é cortado nem cruza o disco`, async ({
        page,
      }) => {
        await semMovimento(page);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        await espacar(page);
        const achados: string[] = [];
        // A volta ao primeiro: só depois de uma troca a palavra dele fica em letras soltas.
        for (const nome of [...nomes, nomes[0] ?? '']) {
          await botao(page, nome).dispatchEvent('click');
          await expect(botao(page, nome)).toHaveAttribute('aria-pressed', 'true');
          achados.push(...(await cortados(page)));
        }
        expect(achados).toEqual([]);
      });

    test('R-06: o bot fica parado em cima do disco, no meio', async ({ page }) => {
      await semMovimento(page);
      await page.goto(caminho);
      const bot = await page.locator('.topo .bot svg').boundingBox();
      const disco = await page.locator('.topo-disco').boundingBox();
      if (!bot || !disco) throw new Error('falta o bot ou o disco');
      expect(bot.x + bot.width / 2).toBeCloseTo(disco.x + disco.width / 2, 0);
      expect(Math.abs(bot.y + bot.height - disco.y - 2)).toBeLessThan(0.5);
    });

    test('R-14: o axe não acusa nada em nenhuma das cinco escolhas', async ({ page }) => {
      await semMovimento(page);
      await page.goto(caminho);
      for (const nome of nomes) {
        await botao(page, nome).click();
        expect(await violacoesDoAxe(page), nome).toEqual([]);
      }
    });

    test('R-07: as letras entram e saem, a pílula muda de largura e tudo para', async ({
      page,
    }) => {
      await page.goto(caminho);
      await page.evaluate(() => document.fonts.ready);
      const pilula = page.locator('.topo-palavra');
      const largura = () => pilula.evaluate((parte) => parte.getBoundingClientRect().width);
      const antes = await largura();
      expect(await animacoes(page)).toBe(0);
      // Escolhe e para a troca no começo, na mesma tarefa: nenhum tempo passa no meio.
      const animadas = await page.evaluate(async (nome) => {
        const alvo = [...document.querySelectorAll<HTMLElement>('.topo-escolha button')];
        alvo.find((parte) => parte.textContent === nome)?.click();
        await Promise.resolve();
        const daTroca = document
          .getAnimations()
          .filter((animacao) => !(animacao instanceof CSSTransition));
        for (const animacao of daTroca) {
          animacao.pause();
          animacao.currentTime = 0;
        }
        return daTroca.length;
      }, automacao);
      const { palavra } = textos.topo.servicos.automacao;
      const saiu = textos.topo.servicos.aplicativo.palavra;
      // Cada letra, sem o espaço, a palavra que entra e a pílula.
      expect(animadas).toBe(`${saiu}${palavra}`.replaceAll(' ', '').length + 2);
      // A pílula ainda tem a largura antiga, e a palavra nova não quebra a linha dentro dela.
      const alturaDaPilula = await pilula.evaluate((parte) => parte.clientHeight);
      const altoDaLetra = await pilula.evaluate((parte) =>
        parseFloat(getComputedStyle(parte).fontSize),
      );
      expect(alturaDaPilula).toBeLessThan(altoDaLetra * 1.2);
      expect(await largura()).toBeCloseTo(antes, 0);
      const altura = (seletor: string) =>
        page
          .locator(seletor)
          .first()
          .evaluate((parte) => parte.getBoundingClientRect().y);
      const meio = await altura('.topo-palavra');
      // No começo, a que sai está no lugar, e a que entra, embaixo.
      expect(Math.abs((await altura('.topo-sai i:first-child')) - meio)).toBeLessThan(10);
      expect(await altura('.topo-entra i:first-child')).toBeGreaterThan(meio + 30);
      await page.evaluate(() => document.getAnimations().forEach((parte) => parte.finish()));
      await expect(page.locator('.topo-sai')).toBeHidden();
      expect(Math.abs((await altura('.topo-entra i:first-child')) - meio)).toBeLessThan(10);
      expect(await animacoes(page)).toBe(0);
    });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-07: aparece o primeiro serviço, sem os botões, que não fariam nada', async ({
        page,
      }) => {
        await page.goto(caminho);
        await expect(page.locator('.topo-palavra')).toBeVisible();
        await expect(page.locator('.topo-palavra')).toHaveText(servicos[0]?.palavra ?? '');
        await expect(page.locator('.topo .bot')).toBeVisible();
        await expect(page.locator('.topo button').filter({ visible: true })).toHaveCount(0);
      });
    });
  });
}

// O alto contraste tira o fundo e a sombra.
test('R-14: no alto contraste, o escolhido tem borda, também com o foco', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const corDaBorda = (nome: string) =>
    botao(page, nome).evaluate((parte) => getComputedStyle(parte).borderTopColor);
  await botao(page, 'Aplicativo').focus();
  await expect(botao(page, 'Aplicativo')).toHaveCSS('border-top-width', '4px');
  expect(await corDaBorda('Aplicativo')).not.toBe(await corDaBorda('Sistema'));
  await expect(botao(page, 'Sistema')).toHaveCSS('outline', /1px/);
});

test('R-14: só o escolhido em mostarda tem contorno, porque a cor some no fundo', async ({
  page,
}) => {
  await semMovimento(page);
  await page.goto('/');
  await botao(page, 'Sistema').click();
  await expect(botao(page, 'Sistema')).toHaveCSS('box-shadow', /rgb\(27, 22, 19\).* 2px inset/);
  await botao(page, 'Site').click();
  await expect(botao(page, 'Site')).toHaveCSS('box-shadow', 'none');
});

test('R-14: com movimento reduzido, a escolha troca tudo sem animar', async ({ page }) => {
  await semMovimento(page);
  await page.goto('/');
  await botao(page, 'Automação').click();
  await expect(page.locator('.topo-entra')).toHaveText('a automação');
  await expect(page.locator('.topo-sai')).toBeHidden();
  expect(await animacoes(page)).toBe(0);
  await expect(page.locator('.topo .bot')).not.toHaveAttribute('style', /--altura: [1-9]/);
});

const altura = (page: Page) =>
  page.locator('.topo .bot').evaluate((bot) => bot.style.getPropertyValue('--altura'));

for (const { width, menor, maior } of [
  // O impulso de 230 sobe 15 px; o de 430, 54.
  { width: 360, menor: 10, maior: 17 },
  { width: 1280, menor: 45, maior: 56 },
]) {
  test(`R-07: a escolha faz o bot pular, a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install();
    await page.goto('/');
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.locator('.topo-disco').scrollIntoViewIfNeeded();
    // O laço só anda depois de o navegador avisar que a cena está na tela.
    await expect
      .poll(async () => {
        await page.keyboard.press('Shift');
        await page.clock.runFor(50);
        return altura(page);
      })
      .toBe('0.0');
    await botao(page, 'Site').click();
    await page.clock.runFor(width === 360 ? 130 : 250);
    expect(Number(await altura(page))).toBeGreaterThan(menor);
    expect(Number(await altura(page))).toBeLessThan(maior);
  });
}

test('R-06: sem o ponteiro por perto, o bot olha para dentro do disco', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const bot = await page.locator('.topo .bot').boundingBox();
  const disco = await page.locator('.topo-disco').boundingBox();
  if (!bot || !disco) throw new Error('falta o bot ou o disco');
  const x = disco.x + disco.width * 0.3 - bot.x - bot.width / 2;
  const y = disco.y + disco.height - bot.y - bot.height / 2;
  // O começo do desenho muda com o olhar, e não com o piscar.
  const ponto = (desenho: string | null) => desenho?.slice(1).split(/[ L]/, 2).map(Number) ?? [];
  const esperado = ponto(olho(-1, mirar(x, y)));
  await expect(async () => {
    await page.keyboard.press('Shift');
    const agora = ponto(await page.locator('.topo .bot path').first().getAttribute('d'));
    expect(agora[0]).toBeCloseTo(esperado[0] ?? NaN, 0);
    expect(agora[1]).toBeCloseTo(esperado[1] ?? NaN, 0);
  }).toPass({ timeout: 10_000 });
});
