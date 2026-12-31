// Sobre mim no navegador, nas duas línguas (R-11): as escolhas, a passagem, a foto e o bot.
import type { Page } from '@playwright/test';
import { FOTO_DE_FRENTE, arquivoDaFoto } from '../../src/fotos/medidas.mjs';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

const CORES = ['rgb(45, 79, 209)', 'rgb(240, 179, 35)', 'rgb(242, 74, 29)', 'rgb(30, 122, 87)'];
const BRANCO = 'rgb(255, 255, 255)';
/** Os dois lados de cada mudança do desenho, em 600 e em 900 px, e as pontas. */
const LARGURAS = [320, 360, 599, 600, 768, 899, 900, 1280, 1920];
/** Onde o queixo fica na foto, a partir do alto (processo/telas/README.md). */
const QUEIXO = 543 / FOTO_DE_FRENTE.altura;

const secao = (page: Page) => page.locator('#quem');
const etapa = (page: Page, name: string) => secao(page).getByRole('button', { name, exact: true });
const frases = (page: Page) => page.locator('.sobre-etapas p:visible');
const escolhida = (page: Page) => page.locator('.sobre-etapas [aria-pressed="true"]');

/**
 * Adianta o relógio parado, em passos, até a passagem chegar à etapa. O aviso de que o painel está
 * na tela vem do navegador, no tempo de verdade.
 */
const passarAte = (page: Page, nome: string) =>
  expect
    .poll(
      async () => {
        // Menos que a pausa em cada etapa, de 1,9 s: nenhuma passa sem ser vista.
        await page.clock.runFor(500);
        return escolhida(page).textContent();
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

/** O que está errado no painel: o bot, o objeto da etapa, a foto e a legenda. */
const errosDoPainel = (page: Page) =>
  page.evaluate((queixo) => {
    const caixa = (seletor: string) => {
      const elemento = document.querySelector(seletor);
      if (!elemento) throw new Error(`não há ${seletor}`);
      return elemento.getBoundingClientRect();
    };
    const dentro = (a: DOMRect, b: DOMRect) =>
      a.left >= b.left - 0.5 &&
      a.right <= b.right + 0.5 &&
      a.top >= b.top - 0.5 &&
      a.bottom <= b.bottom + 0.5;
    const encosta = (a: DOMRect, b: DOMRect) =>
      a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const painel = caixa('.sobre-painel');
    const bot = caixa('.sobre-painel .bot svg');
    const objeto = caixa('.sobre-objeto-a-vista');
    const foto = caixa('.sobre-foto img');
    const legenda = caixa('.sobre-legenda');
    const cobertos = [...document.querySelectorAll('#quem :is(h2, p, button)')].filter((parte) => {
      const texto = document.createRange();
      texto.selectNodeContents(parte);
      return [parte.getBoundingClientRect(), ...texto.getClientRects()].some(
        (area) => encosta(area, bot) || encosta(area, objeto),
      );
    });
    const meio = Math.abs(bot.x + bot.width / 2 - objeto.x - objeto.width / 2);
    const erros = {
      'o bot sai do painel': !dentro(bot, painel),
      'o bot não pisa no objeto': meio > 1 || Math.abs(bot.bottom - objeto.top - 2) > 1,
      'o objeto sai do painel': !dentro(objeto, painel),
      'a foto passa da borda': !dentro(foto, painel),
      'a foto não encosta embaixo': Math.abs(foto.bottom - painel.bottom) > 0.5,
      'a foto perdeu a proporção': Math.abs(foto.width / foto.height - 756 / 652) > 0.01,
      'a legenda cobre o queixo': legenda.top < foto.top + foto.height * queixo,
      'a legenda sai do painel': !dentro(legenda, painel),
    };
    return [
      ...cobertos.map(({ textContent }) => `o bot ou o objeto cobre ${textContent}`),
      ...Object.entries(erros).flatMap(([erro, aconteceu]) => (aconteceu ? [erro] : [])),
    ].map((erro) => `${innerWidth} px: ${erro}`);
  }, QUEIXO);

/** Os textos à vista na seção que saem da tela ou da própria caixa, ou que cobrem outra parte. */
const textosSemEspaco = (page: Page) =>
  page.evaluate(() => {
    const partes = [...document.querySelectorAll('#quem :is(h2, h3, p, button, li > span)')]
      .filter((parte) => parte.checkVisibility({ visibilityProperty: true }))
      .map((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        return {
          nome: parte.textContent,
          caixa: parte.getBoundingClientRect(),
          texto: texto.getBoundingClientRect(),
          foraDoPainel: !parte.closest('.sobre-painel'),
        };
      });
    const painel = document.querySelector('.sobre-painel')?.getBoundingClientRect();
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

/** As linhas de cada texto da seção com uma fonte, e se o navegador já a carregou. */
const comAFonte = (page: Page, fonte: string, seletor = '#quem :is(h2, h3, p, li > span)') =>
  page.locator('#quem').evaluate(
    (secao, [nome, alvo]) => {
      secao.style.fontFamily = `"${nome}"`;
      const linhas = [...document.querySelectorAll(alvo)].map((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        const altura = texto.getBoundingClientRect().height;
        const quantas = Math.round(altura / parseFloat(getComputedStyle(parte).lineHeight));
        return `${innerWidth} px: ${parte.textContent} em ${quantas}`;
      });
      secao.style.fontFamily = '';
      const pronta = [400, 700, 800].every((peso) =>
        document.fonts.check(`${peso} 20px "${nome}"`),
      );
      return { linhas, pronta };
    },
    [fonte, seletor] as const,
  );

/** A espera é no Node: dentro da página, ela trava o Firefox sem JavaScript. */
async function esperarFontes(page: Page) {
  for (const fonte of ['Figtree', 'Figtree reserva'])
    await expect.poll(async () => (await comAFonte(page, fonte)).pronta).toBe(true);
}

/** Enquanto a Figtree não chega, o Firefox usa a Arial, e os outros usam a reserva. */
async function conferirLinhas(page: Page, width: number, seletor?: string) {
  await page.setViewportSize({ width, height: 720 });
  const { linhas } = await comAFonte(page, 'Figtree', seletor);
  expect.soft((await comAFonte(page, 'Arial', seletor)).linhas).toEqual(linhas);
  expect.soft((await comAFonte(page, 'Figtree reserva', seletor)).linhas).toEqual(linhas);
}

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  const { etapas, foto, titulo, faixa, promessas } = textos.quem;

  test.describe(`Sobre mim, em ${caminho}`, () => {
    test.describe('com movimento reduzido', () => {
      test.use({ contextOptions: { reducedMotion: 'reduce' } });

      test('R-11: cada etapa, pelo teclado, mostra só a frase, a cor e o objeto dela', async ({
        page,
      }) => {
        await page.goto(caminho);
        for (const [i, { nome, texto }] of etapas.entries()) {
          await etapa(page, nome).press(i % 2 === 0 ? 'Enter' : 'Space');
          await expect(escolhida(page)).toHaveText([nome]);
          await expect(frases(page)).toHaveText([texto]);
          await expect(page.locator('.sobre-painel')).toHaveCSS('background-color', CORES[i] ?? '');
          const opacidades = await page
            .locator('.sobre-objeto')
            .evaluateAll((objetos) => objetos.map((objeto) => getComputedStyle(objeto).opacity));
          expect(opacidades).toEqual(etapas.map((_, k) => (k === i ? '1' : '0')));
        }
      });

      // Uma medida da página inteira por teste: cada seção nova a deixa mais demorada.
      for (const [{ nome, texto }, tema] of [
        ...etapas.map((dados) => [dados, 'claro'] as const),
        [etapas[3], 'escuro'] as const,
      ])
        test(`R-14: em ${nome}, no tema ${tema}, o axe não acusa nada`, async ({ page }) => {
          await page.goto(caminho);
          await escolherTema(page, tema);
          await etapa(page, nome).press('Enter');
          await expect(frases(page)).toHaveText([texto]);
          expect(await violacoesDoAxe(page)).toEqual([]);
        });

      test('R-11: o título, a faixa e as quatro promessas ficam sempre à vista', async ({
        page,
      }) => {
        await page.goto(caminho);
        await expect(secao(page).getByRole('heading', { level: 2 })).toHaveText(titulo);
        await expect(secao(page).getByRole('heading', { level: 3 })).toHaveText(faixa);
        await etapa(page, etapas[2].nome).press('Enter');
        await expect(page.locator('.sobre-promessas span:visible')).toHaveText([...promessas]);
        await expect(secao(page).locator('.botao')).toHaveText(textos.comecar);
      });

      test('R-11, R-06, R-15: de 320 a 1920 px, a foto cabe inteira, a legenda fica abaixo do queixo e o bot não cobre nada', async ({
        page,
      }) => {
        await page.goto(caminho);
        const erros: string[] = [];
        for (const width of LARGURAS) {
          await page.setViewportSize({ width, height: 720 });
          for (const { nome } of etapas) {
            await etapa(page, nome).press('Enter');
            erros.push(...(await errosDoPainel(page)));
          }
          const linhas = await page.locator('.sobre-legenda').evaluate((legenda) => {
            const texto = document.createRange();
            texto.selectNodeContents(legenda);
            return texto.getClientRects().length;
          });
          expect(linhas, `linhas da legenda em ${width} px`).toBe(1);
        }
        expect(erros).toEqual([]);
      });

      test('R-14: a etapa não escolhida, mais clara, tem letra grande em qualquer largura', async ({
        page,
      }) => {
        await page.goto(caminho);
        const corpo = () =>
          etapa(page, etapas[1].nome).evaluate((botao) =>
            parseFloat(getComputedStyle(botao).fontSize),
          );
        for (const [width, height] of [
          [320, 640],
          [900, 360],
          [1280, 720],
        ] as const) {
          await page.setViewportSize({ width, height });
          expect(await corpo(), `${width} × ${height}`).toBeGreaterThanOrEqual(24);
        }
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
        await expect(etapa(page, etapas[0].nome)).toHaveCSS('word-spacing', /^[1-9]/);
        const erros: string[] = [];
        for (const width of [320, 900, 1280]) {
          await page.setViewportSize({ width, height: 720 });
          for (const { nome } of etapas) {
            await etapa(page, nome).press('Enter');
            erros.push(...(await textosSemEspaco(page)));
          }
        }
        expect(erros).toEqual([]);
      });

      test('R-15: a frase mais longa cabe, e trocar de etapa não mexe no resto', async ({
        page,
      }) => {
        await page.goto(caminho);
        const fixas = '.sobre-quadro > .botao, .sobre-painel, .sobre-promessas, #duvidas';
        for (const [width, height] of [
          [320, 640],
          [1280, 720],
          [900, 360],
        ] as const) {
          await page.setViewportSize({ width, height });
          await etapa(page, etapas[0].nome).press('Enter');
          const antes = await lugares(page, fixas);
          await etapa(page, etapas[3].nome).press('Enter');
          // Em décimos de pixel. No Firefox a rolagem para em fração de pixel, e a soma com ela pode
          // arredondar um décimo para o outro lado.
          const desvios = (await lugares(page, fixas)).flatMap((medidas, i) =>
            medidas.map((medida, j) => Math.abs(medida - (antes[i]?.[j] ?? Infinity))),
          );
          expect(desvios).toHaveLength(4 * 4);
          expect(Math.max(...desvios)).toBeLessThanOrEqual(1);
          const [daFrase, doBotao, daEtapa] = await Promise.all([
            frases(page).boundingBox(),
            page.locator('.sobre-quadro > .botao').boundingBox(),
            etapa(page, etapas[3].nome).boundingBox(),
          ]);
          if (!daFrase || !doBotao || !daEtapa) throw new Error('falta uma parte na tela');
          const altura = await frases(page).evaluate((frase) => frase.scrollHeight);
          expect(daFrase.y + altura).toBeLessThanOrEqual(doBotao.y);
          expect(daFrase.y).toBeGreaterThanOrEqual(daEtapa.y + daEtapa.height);
        }
      });
    });

    test('R-11: a foto tem descrição e não mexe em nada ao chegar', async ({ page }) => {
      let soltar = () => {};
      const presa = new Promise<void>((pronto) => (soltar = pronto));
      await page.route(`**/${arquivoDaFoto(FOTO_DE_FRENTE, 756)}`, async (rota) => {
        await presa;
        await rota.continue();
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
      await expect.poll(largura).toBe(756);
      expect(await lugares(page)).toEqual(antes);
    });

    test('R-21: a foto espera fora da tela, sobe quando o painel chega e para no lugar', async ({
      page,
    }) => {
      await page.goto(caminho);
      const daFoto = page.locator('.sobre-foto img');
      await expect(daFoto).toHaveCSS('opacity', '0');
      await page.locator('.sobre-painel').scrollIntoViewIfNeeded();
      await expect(daFoto).toHaveCSS('opacity', '1');
      await expect.poll(() => daFoto.evaluate((img) => img.getAnimations().length)).toBe(0);
      const erros = await errosDoPainel(page);
      expect(erros.filter((erro) => erro.includes('foto'))).toEqual([]);
    });

    // Com a foto no alto da tela, o navegador a usa como referência para manter a página no lugar.
    test('R-21: a página não rola sozinha quando a foto sobe', async ({ page }) => {
      await page.goto(caminho);
      const daFoto = page.locator('.sobre-foto img');
      await expect(daFoto).toHaveCSS('opacity', '0');
      const antes = await page.locator('.sobre-painel').evaluate((painel) => {
        scrollTo(0, painel.getBoundingClientRect().top + scrollY + 1);
        return scrollY;
      });
      await expect(daFoto).toHaveCSS('opacity', '1');
      await expect.poll(() => daFoto.evaluate((img) => img.getAnimations().length)).toBe(0);
      expect(await page.evaluate(() => scrollY)).toBe(antes);
    });

    test('R-11: passa uma vez pelas quatro e para na primeira, sem pedir mais quadros', async ({
      page,
    }) => {
      await page.clock.install();
      await page.goto(caminho);
      await page.clock.pauseAt(Date.now() + 60_000);
      await page.locator('.sobre-painel').scrollIntoViewIfNeeded();
      await passarAte(page, etapas[1].nome);
      await passarAte(page, etapas[2].nome);
      await passarAte(page, etapas[3].nome);
      await passarAte(page, etapas[0].nome);
      await page.clock.runFor(20_000);
      await expect(escolhida(page)).toHaveText([etapas[0].nome]);
      await page.evaluate(() => {
        window.requestAnimationFrame = () => {
          throw new Error('pediu um quadro parado');
        };
      });
      await page.clock.runFor(2000);
      // O objeto chega com uma transição do estilo, que não segue o relógio parado.
      await expect.poll(() => errosDoPainel(page)).toEqual([]);
    });

    test('R-11: a etapa que desliza até o mouse parado não corta a passagem', async ({ page }) => {
      await page.clock.install();
      await page.goto(caminho);
      await page.clock.pauseAt(Date.now() + 60_000);
      const segunda = etapa(page, etapas[1].nome);
      await segunda.scrollIntoViewIfNeeded();
      const caixa = await segunda.boundingBox();
      if (!caixa) throw new Error('a segunda etapa não está na tela');
      const x = caixa.x + caixa.width + 10;
      const y = caixa.y + caixa.height / 2;
      await page.mouse.move(x, y);
      await passarAte(page, etapas[1].nome);
      // O deslize é uma transição do estilo, no relógio de verdade.
      await expect
        .poll(() =>
          page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.textContent, [
            x,
            y,
          ] as const),
        )
        .toBe(etapas[1].nome);
      await passarAte(page, etapas[2].nome);
      // O LEIA.md do movimento pede a medida também depois de a cena começar.
      await page.clock.resume();
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test('R-14: no alto contraste, o recado se lê, e a etapa escolhida tem a marca', async ({
      page,
    }) => {
      await page.emulateMedia({
        forcedColors: 'active',
        colorScheme: 'dark',
        reducedMotion: 'reduce',
      });
      await page.goto(caminho);
      await expect(page.locator('.sobre-recado')).toHaveCSS('background-color', BRANCO);
      const marcas = await page.locator('.sobre-etapas button').evaluateAll((botoes) =>
        botoes.map((botao) => {
          const { backgroundColor, transform } = getComputedStyle(botao, '::before');
          const { backgroundColor: daPagina } = getComputedStyle(document.body);
          return transform === 'none' && backgroundColor !== daPagina;
        }),
      );
      expect(marcas).toEqual([true, false, false, false]);
    });

    test('R-14: no papel, as quatro frases aparecem, sem o bot nem os objetos', async ({
      page,
    }) => {
      await page.goto(caminho);
      await page.emulateMedia({ media: 'print' });
      const pintadas = await page
        .locator('.sobre-etapas p')
        .evaluateAll((partes) =>
          partes.map((parte) =>
            parte.checkVisibility({ opacityProperty: true, visibilityProperty: true })
              ? getComputedStyle(parte).opacity
              : 'escondida',
          ),
        );
      expect(pintadas).toEqual(['1', '1', '1', '1']);
      await expect(page.locator('.sobre-objeto:visible, .sobre .bot:visible')).toHaveCount(0);
      // O fundo dos ícones não imprime: o traço branco sumiria no papel.
      const tracos = await page.locator('.sobre-promessas li').evaluateAll((itens) =>
        itens.map((item) => {
          const icone = item.querySelector('svg');
          return icone && getComputedStyle(icone).stroke === getComputedStyle(item).color;
        }),
      );
      expect(tracos).toEqual([true, true, true, true]);
    });

    for (const javaScriptEnabled of [true, false]) {
      test.describe(`com a fonte chegando, JavaScript ${javaScriptEnabled}`, () => {
        test.use({ javaScriptEnabled, contextOptions: { reducedMotion: 'reduce' } });

        test('R-15: as promessas não mudam de número de linhas', async ({ page }) => {
          await page.goto(caminho);
          await esperarFontes(page);
          for (const width of [
            320, 330, 345, 360, 375, 380, 385, 390, 395, 412, 419, 420, 430, 459, 460, 480, 600,
            768, 899, 900, 960, 1023, 1024, 1280,
          ])
            await conferirLinhas(page, width, '.sobre-promessas span');
        });

        test('R-15: nenhum texto muda de número de linhas', async ({ page }) => {
          await page.goto(caminho);
          await esperarFontes(page);
          for (const width of [320, 330, 345, 360, 768, 900, 1024, 1280])
            await conferirLinhas(page, width);
        });
      });
    }

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-11, R-14: as quatro frases aparecem, cada uma embaixo da sua etapa', async ({
        page,
      }) => {
        await page.goto(caminho);
        await expect(page.locator('.sobre-etapas :is(button, p):visible')).toHaveText(
          etapas.flatMap(({ nome, texto }) => [nome, texto]),
        );
        const alturas = (await lugares(page, '.sobre-etapas :is(button, p)')).map(([, y = 0]) => y);
        expect(alturas).toEqual(alturas.toSorted((a, b) => a - b));
        expect(await errosDoPainel(page)).toEqual([]);
      });
    });
  });
}
