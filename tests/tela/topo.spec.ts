// O topo no navegador (R-07): a troca, as medidas, a foto, o bot e o leitor de tela, nas duas línguas.
import type { Page } from '@playwright/test';
import { mirar, olho } from '../../src/movimento/contas';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { FOLGA } from './apoio/folga';
import { tab } from './apoio/menu';
import { esperarReact } from './apoio/react';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

const LARGURAS = [320, 360, 390, 430, 559, 560, 768, 900, 1024, 1199, 1200, 1280, 1920];
/** As dos celulares, e as de perto de onde o apoio e a fila de botões mudam de linha. */
const LARGURAS_DAS_LINHAS = [
  320, 330, 345, 360, 375, 389, 390, 393, 412, 430, 439, 440, 480, 540, 559, 560, 768, 900, 1024,
  1060, 1080, 1280,
];
/** IA, automação, sistema, atendimento e site. */
const CORES = [
  'rgb(45, 79, 209)',
  'rgb(242, 74, 29)',
  'rgb(240, 179, 35)',
  'rgb(30, 122, 87)',
  'rgb(143, 165, 238)',
];

const botao = (page: Page, name: string) =>
  page.locator('.topo').getByRole('button', { name, exact: true });
/** Escolhe sem rolar a página até o botão, e espera a escolha aparecer. */
async function escolher(page: Page, nome: string) {
  await botao(page, nome).dispatchEvent('click');
  await expect(botao(page, nome)).toHaveAttribute('aria-pressed', 'true');
}
const semMovimento = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });
/**
 * Para o relógio antes do primeiro passo da passagem, que é de 3,4 s: num computador lento, ela
 * trocaria a frase no meio do teste. Pede o clock.install antes de abrir a página.
 */
async function pararORelogio(page: Page) {
  await esperarReact(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
}
const animacoes = (page: Page) => page.evaluate(() => document.getAnimations().length);

/** As do cartão do celular, que vai até 559 px. */
const LARGURAS_DO_CARTAO = [320, 360, 390, 430, 559];

/** As partes do cartão e as que ficam em volta, como estão na tela. */
const cartao = (page: Page) =>
  page.locator('.topo').evaluate((topo) => {
    const caixa = (seletor: string) => {
      const parte = topo.querySelector(seletor);
      if (!parte) throw new Error(`falta ${seletor}`);
      return parte.getBoundingClientRect();
    };
    const { paddingLeft, paddingRight } = getComputedStyle(topo);
    const lugar = topo.getBoundingClientRect();
    return {
      texto: {
        left: lugar.left + parseFloat(paddingLeft),
        right: lugar.right - parseFloat(paddingRight),
      },
      titulo: caixa('h1'),
      apoio: caixa('.topo-apoio'),
      disco: caixa('.topo-disco'),
      cantos: getComputedStyle(topo.querySelector('.topo-disco') ?? topo).borderRadius,
      foto: caixa('.foto'),
      tela: caixa('.topo-tela[data-escolhida="true"] :is(.notebook, .celular)'),
      etiqueta: caixa('.topo-etiqueta'),
      bot: caixa('.bot svg'),
      acao: caixa('.topo-acao .botao'),
      escolha: caixa('.topo-escolha'),
      botoes: [...topo.querySelectorAll('.topo-escolha button')].map((parte) =>
        parte.getBoundingClientRect(),
      ),
    };
  });

/** Quantos botões há em cada fila, de cima para baixo. */
const porFila = (botoes: { y: number }[]) =>
  [...new Set(botoes.map(({ y }) => Math.round(y)))].map(
    (alto) => botoes.filter(({ y }) => Math.round(y) === alto).length,
  );

/** Onde está cada parte que não pode andar, e a altura da página. */
const lugares = (page: Page) =>
  page.evaluate(() => {
    const partes =
      '.topo-linha, .topo-apoio, .topo-acao, .topo button, .topo-disco, .topo-etiqueta, #servicos';
    return [...document.querySelectorAll(partes)]
      .map((parte) => parte.getBoundingClientRect())
      .map(({ x, y }) => [Math.round(x), Math.round(y)])
      .concat([[0, document.body.scrollHeight]]);
  });

/**
 * Os textos e botões à vista que o desenho do topo cobre: o disco, o bot, a tela e a etiqueta. O
 * menu fechado do celular fica por cima do disco, mas invisível, e não conta.
 */
const cobertos = (page: Page) =>
  page.evaluate(() => {
    const cruza = (a: DOMRect, b: DOMRect) =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const daTela = (seletor: string) => [...document.querySelectorAll(seletor)];
    const desenho = daTela(
      '.topo .bot svg, .topo-disco, .topo-etiqueta, .topo-tela[data-escolhida="true"] :is(.notebook, .celular)',
    );
    const textos =
      '.topo-linha, .topo-palavra, .topo-apoio, .topo button, header a, header button, #servicos h2';
    return daTela(textos)
      .filter((parte) => parte.checkVisibility({ visibilityProperty: true }))
      .filter((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        const caixas = [texto.getBoundingClientRect()];
        if (parte.matches('button, .topo-palavra')) caixas.push(parte.getBoundingClientRect());
        return caixas.some((caixa) =>
          desenho.some((outra) => cruza(caixa, outra.getBoundingClientRect())),
        );
      })
      .map((parte) => `${innerWidth} × ${innerHeight}: ${parte.textContent}`);
  });

/**
 * O que cobre o rosto: as partes do desenho que ficam em cima de um ponto pintado da foto, do alto da
 * cabeça até o queixo, a 690 dos 964 px. Lê o desenho da foto, e por isso vale para o perfil.
 */
const sobreORosto = (page: Page) =>
  page.evaluate(async () => {
    const foto = document.querySelector<HTMLImageElement>('.topo .foto');
    if (!foto) throw new Error('falta a foto');
    await foto.decode();
    const [largura, altura] = [839, 964];
    const folha = Object.assign(document.createElement('canvas'), {
      width: largura,
      height: altura,
    });
    const lapis = folha.getContext('2d');
    if (!lapis) throw new Error('o navegador não tem canvas');
    lapis.drawImage(foto, 0, 0, largura, altura);
    const lugar = foto.getBoundingClientRect();
    const escala = lugar.width / largura;
    return [
      ...document.querySelectorAll(
        '.topo .bot svg, .topo-etiqueta, [data-escolhida="true"] :is(.notebook, .celular)',
      ),
    ]
      .filter((parte) => {
        const caixa = parte.getBoundingClientRect();
        const x = Math.max(0, Math.floor((caixa.left - lugar.left) / escala));
        const y = Math.max(0, Math.floor((caixa.top - lugar.top) / escala));
        const ate = {
          x: Math.min(largura, (caixa.right - lugar.left) / escala),
          y: Math.min(690, (caixa.bottom - lugar.top) / escala),
        };
        if (ate.x - x < 1 || ate.y - y < 1) return false;
        const { data } = lapis.getImageData(x, y, ate.x - x, ate.y - y);
        return data.some((valor, i) => i % 4 === 3 && valor > 128);
      })
      .map((parte) => `${innerWidth} × ${innerHeight}: ${parte.getAttribute('class') ?? 'bot'}`);
  });

/** As partes do topo que passam da borda da tela. A foto é cortada pelo disco, e por isso fica fora. */
const foraDaTela = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.topo *:not(.foto)')]
      .filter((parte) => {
        const { left, right } = parte.getBoundingClientRect();
        return left < 0 || right > document.documentElement.clientWidth + 0.5;
      })
      .map((parte) => `${innerWidth} px: ${parte.getAttribute('class')} passa da borda`),
  );

/**
 * As linhas de cada texto do topo e as filas de botões, com cada fonte: com a letra no tamanho certo,
 * e com ela mais estreita e mais larga, na folga combinada. Devolve o que muda.
 */
const mudamDeLinha = (page: Page) =>
  page.evaluate(async (folga) => {
    // A letra média tem 0,45 da altura.
    const porLetra = 0.45 * folga;
    const TEXTOS =
      '.topo-entra, .topo-linha, .topo-apoio, .topo .botao, .topo-etiqueta, .topo button';
    const partes = [...document.querySelectorAll<HTMLElement>(TEXTOS)];
    const topo = document.querySelector<HTMLElement>('.topo');
    if (!topo) throw new Error('falta o topo');
    const contar = (caixas: Iterable<DOMRect>) => {
      const altos: number[] = [];
      for (const { top } of caixas)
        if (!altos.some((alto) => Math.abs(alto - top) < 8)) altos.push(top);
      return altos.length;
    };
    const medir = () => {
      const botoes = [...document.querySelectorAll('.topo-escolha button')];
      const linhas = partes.map((parte) => {
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        return `${parte.textContent}: ${contar(texto.getClientRects())}`;
      });
      return [
        ...linhas,
        `filas de botões: ${contar(botoes.map((botao) => botao.getBoundingClientRect()))}`,
      ];
    };
    const certas = medir();
    const mudadas = new Set<string>();
    for (const fonte of ['Figtree', '"Figtree reserva"', 'Arial']) {
      // Só no topo: no body, cada troca remontaria a página inteira.
      topo.style.fontFamily = fonte;
      await Promise.all(
        [400, 600, 700, 800].map((peso) => document.fonts.load(`${peso} 16px ${fonte}`)),
      );
      for (const [nome, ajuste] of [
        ['mais estreita', -porLetra],
        ['no tamanho certo', 0],
        ['mais larga', porLetra],
      ] as const) {
        for (const parte of partes) {
          parte.style.letterSpacing = '';
          const { letterSpacing, fontSize } = getComputedStyle(parte);
          const daParte = parseFloat(letterSpacing) || 0;
          parte.style.letterSpacing = `${daParte + ajuste * parseFloat(fontSize)}px`;
        }
        medir().forEach((linha, i) => {
          if (linha !== certas[i]) mudadas.add(`${innerWidth} px, ${fonte}, ${nome}: ${linha}`);
        });
      }
    }
    topo.style.fontFamily = '';
    for (const parte of partes) parte.style.letterSpacing = '';
    return [...mudadas];
  }, FOLGA);

/** O espaçamento que a WCAG 1.4.12 manda aguentar. A CSP não deixa pôr um <style>. */
const espacar = (page: Page) =>
  page.evaluate(() => {
    const regra = `line-height: 1.5 !important; letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important`;
    document.styleSheets[0]?.insertRule(`:not(.aparelho *) { ${regra} }`);
  });

/** Os textos à vista do topo que passam da tela, cruzam o desenho ou são cortados pela pílula. */
const cortados = (page: Page) =>
  page.evaluate(() => {
    const caixaDe = (seletor: string) =>
      (document.querySelector(seletor) ?? document.body).getBoundingClientRect();
    const pilula = caixaDe('.topo-palavra');
    const entra = caixaDe('.topo-entra');
    const desenho = {
      disco: caixaDe('.topo-disco'),
      aparelho: caixaDe('.topo-tela[data-escolhida="true"] :is(.notebook, .celular)'),
    };
    const textos = '.topo-linha, .topo-entra, .topo-apoio, .topo button, .topo-etiqueta';
    const achados = [...document.querySelectorAll(textos)].flatMap((parte) => {
      const texto = document.createRange();
      texto.selectNodeContents(parte);
      const { left, right, top, bottom } = texto.getBoundingClientRect();
      // A etiqueta fica em cima do desenho de propósito.
      const cruza = (parteDele: DOMRect) =>
        !parte.matches('.topo-etiqueta') &&
        left < parteDele.right &&
        right > parteDele.left &&
        top < parteDele.bottom &&
        bottom > parteDele.top;
      const problemas = {
        'passa da tela': left < 0 || right > document.documentElement.clientWidth,
        'cruza o disco': cruza(desenho.disco),
        'cruza o aparelho': cruza(desenho.aparelho),
        'passa da pílula':
          parte.matches('.topo-entra') && (left < pilula.left || right > pilula.right),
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

for (const { caminho, textos, umaFilaDesde } of [
  { caminho: '/', textos: pt, umaFilaDesde: 390 },
  { caminho: '/en/', textos: en, umaFilaDesde: 440 },
]) {
  const { topo } = textos;
  const { ia, automacao, sistema, atendimento, site } = topo.servicos;
  const servicos = [ia, automacao, sistema, atendimento, site];
  const nomes = servicos.map(({ nome }) => nome);

  test.describe(`em ${caminho}`, () => {
    test('R-07: começa na frase inteira, em cobalto e sem botão marcado', async ({ page }) => {
      await semMovimento(page);
      await page.goto(caminho);
      await expect(page.locator('.topo-entra')).toHaveText(topo.frase[0]);
      await expect(page.locator('.topo-linha')).toHaveText([topo.frase[1], topo.frase[2]]);
      await expect(page.locator('.topo-palavra')).toHaveCSS('background-color', CORES[0] ?? '');
      await expect(page.locator('.topo-disco')).toHaveCSS('background-color', CORES[0] ?? '');
      await expect(page.locator('.topo-escolha [aria-pressed="true"]')).toHaveCount(0);
    });

    for (const tema of ['claro', 'escuro'] as const)
      test(`R-07, R-18: no tema ${tema}, cada escolha troca a cor da palavra, do disco, do botão e do bot`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(caminho);
        await escolherTema(page, tema);
        for (const [i, { nome, palavra }] of servicos.entries()) {
          const cor = CORES[i] ?? '';
          await botao(page, nome).click();
          await expect(page.locator('.topo-entra')).toHaveText(palavra);
          await expect(page.locator('.topo-palavra')).toHaveCSS('background-color', cor);
          await expect(page.locator('.topo-disco')).toHaveCSS('background-color', cor);
          await expect(botao(page, nome)).toHaveCSS('background-color', cor);
          await expect(page.locator('.topo .bot circle')).toHaveCSS('fill', cor);
        }
      });

    test('R-07, R-14: o leitor de tela lê a frase do começo uma vez só, em toda escolha', async ({
      page,
    }) => {
      await semMovimento(page);
      await page.goto(caminho);
      for (const { nome } of servicos) {
        await botao(page, nome).click();
        const marcar = (outro: string) => (outro === nome ? ' [pressed]' : '');
        await expect(page.locator('.topo')).toMatchAriaSnapshot(`
          - /children: equal
          - heading "${topo.frase.join(' ')}" [level=1]
          - paragraph: ${topo.apoio}
          - button "${textos.comecar}"
          - img "${topo.foto}"
          - paragraph: ${topo.etiqueta}
          - group "${topo.escolha}":
            - /children: equal
${nomes.map((outro) => `            - button "${outro}"${marcar(outro)}`).join('\n')}
        `);
      }
    });

    test('R-07, R-14: o teclado escolhe com Enter e com Espaço', async ({ page }) => {
      await page.goto(caminho);
      await botao(page, automacao.nome).focus();
      await page.keyboard.press('Enter');
      await expect(botao(page, automacao.nome)).toHaveAttribute('aria-pressed', 'true');
      await botao(page, sistema.nome).focus();
      await page.keyboard.press('Space');
      await expect(botao(page, sistema.nome)).toHaveAttribute('aria-pressed', 'true');
    });

    // Uma largura por teste: juntas, no WebKit do CI, passavam do limite de tempo.
    for (const width of LARGURAS)
      test(`R-07: a ${width} px, nenhuma escolha empurra o resto da página`, async ({ page }) => {
        await semMovimento(page);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        // Antes da primeira escolha, a palavra ainda não está em letras soltas.
        const antes = await lugares(page);
        for (const nome of nomes) {
          await escolher(page, nome);
          expect(await lugares(page), nome).toEqual(antes);
        }
      });

    for (const { width, ordem } of [
      { width: 360, ordem: ['h1', '.topo-apoio', '.topo-palco', '.topo-acao', '.topo-escolha'] },
      { width: 768, ordem: ['h1', '.topo-apoio', '.topo-acao', '.topo-palco', '.topo-escolha'] },
      // A foto fica ao lado.
      { width: 1280, ordem: ['h1', '.topo-apoio', '.topo-acao', '.topo-escolha'] },
    ])
      test(`R-07: a ${width} px, as partes do topo descem na ordem do desenho`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho);
        const saltos = await page.locator('.topo').evaluate(
          (topo, seletores) =>
            seletores
              .map((seletor) => topo.querySelector(seletor)?.getBoundingClientRect())
              .map((caixa, i, caixas) => (caixa?.top ?? NaN) - (caixas[i - 1]?.bottom ?? -Infinity))
              .slice(1),
          ordem,
        );
        expect(saltos).toHaveLength(ordem.length - 1);
        expect(Math.min(...saltos)).toBeGreaterThan(10);
      });

    for (const width of LARGURAS_DO_CARTAO)
      test(`R-07: a ${width} px, a tela e a foto ficam lado a lado num cartão, na largura do texto`, async ({
        page,
      }) => {
        await semMovimento(page);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        for (const nome of nomes) {
          await escolher(page, nome);
          const { texto, disco, cantos, foto, tela, etiqueta, bot, acao } = await cartao(page);
          expect(cantos).toBe('32px');
          expect(disco.left).toBeCloseTo(texto.left, 0);
          expect(disco.right).toBeCloseTo(texto.right, 0);
          expect(acao.left).toBeCloseTo(texto.left, 0);
          expect(acao.right).toBeCloseTo(texto.right, 0);
          // A tela, inteira dentro do cartão, à esquerda do meio; a foto, à direita.
          expect(tela.left).toBeGreaterThan(disco.left);
          expect(tela.top).toBeGreaterThan(disco.top);
          expect(tela.right).toBeLessThan(disco.left + disco.width / 2);
          expect(foto.left + foto.width / 2).toBeGreaterThan(disco.left + disco.width / 2);
          // A cabeça passa do alto do cartão, e a foto encosta embaixo.
          expect(foto.top).toBeLessThan(disco.top - 20);
          expect(foto.bottom).toBeCloseTo(disco.bottom, 0);
          // A etiqueta fica na borda de baixo, longe da tela, e o bot pisa na de cima.
          expect(etiqueta.top + etiqueta.height / 2).toBeCloseTo(disco.bottom, 0);
          expect(etiqueta.top - tela.bottom).toBeGreaterThan(4);
          expect(Math.abs(bot.bottom - disco.top)).toBeLessThanOrEqual(3);
        }
      });

    for (const width of [...LARGURAS_DO_CARTAO, 389, 439, 440])
      test(`R-07, R-14: a ${width} px, os botões do cartão têm 44 × 44 px, e nenhum fica sozinho numa fila`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        const { texto, botoes } = await cartao(page);
        expect(Math.min(...botoes.map((caixa) => caixa.width))).toBeGreaterThanOrEqual(44);
        expect(Math.min(...botoes.map((caixa) => caixa.height))).toBeGreaterThanOrEqual(44);
        expect(porFila(botoes)).toEqual(width >= umaFilaDesde ? [5] : [3, 2]);
        expect(Math.min(...botoes.map(({ left }) => left))).toBeCloseTo(texto.left, 0);
        expect(Math.max(...botoes.map(({ right }) => right))).toBeCloseTo(texto.right, 0);
      });

    test('R-07: a 390 × 780 px, do título ao "Vamos começar" cabe tudo na primeira tela', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 780 });
      await page.goto(caminho);
      await page.evaluate(() => document.fonts.ready);
      const { titulo, acao } = await cartao(page);
      expect(titulo.top).toBeGreaterThan(0);
      expect(acao.bottom).toBeLessThanOrEqual(780);
    });

    // A 980 e a 1120 px, em janela baixa, os botões em inglês chegam mais perto do notebook.
    for (const width of [...LARGURAS, 980, 1120])
      test(`R-06, R-07, R-15: a ${width} px, o desenho não cobre texto, botão nem o rosto`, async ({
        page,
      }) => {
        await semMovimento(page);
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        const achados: string[] = [];
        for (const height of [600, 640, 700, 800, 1080]) {
          await page.setViewportSize({ width, height });
          for (const nome of nomes) {
            await escolher(page, nome);
            achados.push(
              ...(await cobertos(page)),
              ...(await sobreORosto(page)),
              ...(await foraDaTela(page)),
            );
          }
        }
        expect(achados).toEqual([]);
      });

    for (const nome of [undefined, ...nomes])
      test(`R-15: cada texto tem as mesmas linhas nas três fontes, com folga para as letras variarem, ${nome ? `em ${nome}` : 'na frase do começo'}`, async ({
        page,
      }) => {
        await semMovimento(page);
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        if (nome) await escolher(page, nome);
        const mudadas: string[] = [];
        for (const width of LARGURAS_DAS_LINHAS) {
          await page.setViewportSize({ width, height: 800 });
          mudadas.push(...(await mudamDeLinha(page)));
        }
        expect(mudadas).toEqual([]);
      });

    for (const width of [360, 768, 1280])
      test(`R-07: a ${width} px, a foto não desloca o resto ao carregar`, async ({ page }) => {
        let soltar = () => {};
        const presa = new Promise<void>((pronto) => {
          soltar = pronto;
        });
        await page.route('**/foto-topo-*.webp', async (rota) => {
          await presa;
          await rota.continue();
        });
        await semMovimento(page);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho, { waitUntil: 'domcontentloaded' });
        // Com a foto presa, o WebKit não cumpre o document.fonts.ready.
        await expect
          .poll(() => page.evaluate(() => document.fonts.check('800 16px Figtree')))
          .toBe(true);
        const carregada = () =>
          page
            .locator('.topo .foto')
            .evaluate((foto: HTMLImageElement) => foto.complete && foto.naturalWidth > 0);
        expect(await carregada()).toBe(false);
        const antes = await lugares(page);
        soltar();
        await expect.poll(carregada).toBe(true);
        expect(await lugares(page)).toEqual(antes);
      });

    test('R-07: a frase tem três linhas em toda largura e em toda escolha', async ({ page }) => {
      await semMovimento(page);
      await page.goto(caminho);
      await page.evaluate(() => document.fonts.ready);
      const quebradas: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 800 });
        for (const nome of nomes) {
          await escolher(page, nome);
          quebradas.push(
            ...(await page.locator('.topo-entra, .topo-linha').evaluateAll((linhas) =>
              linhas
                .filter((linha) => {
                  const letra = parseFloat(getComputedStyle(linha).fontSize);
                  return linha.getBoundingClientRect().height > letra * 1.5;
                })
                .map((linha) => `${innerWidth} px: ${linha.textContent}`),
            )),
          );
        }
      }
      expect(quebradas).toEqual([]);
    });

    for (const width of [320, 390, 900, 1100, 1280, 1920])
      test(`R-14: a ${width} px, com o texto espaçado, nada é cortado nem cruza o desenho`, async ({
        page,
      }) => {
        await semMovimento(page);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho);
        await page.evaluate(() => document.fonts.ready);
        await espacar(page);
        const achados = await cortados(page);
        for (const nome of nomes) {
          await escolher(page, nome);
          achados.push(...(await cortados(page)));
        }
        expect(achados).toEqual([]);
      });

    // Uma medida da página inteira por teste: as seis juntas chegavam perto do limite de tempo.
    for (const tema of ['claro', 'escuro'] as const) {
      test(`R-14, R-18: o axe não acusa nada sem escolha, no tema ${tema}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(caminho);
        await escolherTema(page, tema);
        expect(await violacoesDoAxe(page)).toEqual([]);
      });

      for (const nome of nomes)
        test(`R-14, R-18: o axe não acusa nada com ${nome}, no tema ${tema}`, async ({ page }) => {
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.goto(caminho);
          await escolherTema(page, tema);
          await escolher(page, nome);
          expect(await violacoesDoAxe(page)).toEqual([]);
        });
    }

    test('R-07: as letras entram e saem, a pílula muda de largura e tudo para', async ({
      page,
    }) => {
      await page.clock.install();
      await page.goto(caminho);
      await pararORelogio(page);
      await page.evaluate(() => document.fonts.ready);
      const pilula = page.locator('.topo-palavra');
      const largura = () => pilula.evaluate((parte) => parte.getBoundingClientRect().width);
      const antes = await largura();
      // A da IA é a mais curta nas duas línguas: a pílula muda bastante.
      // Escolhe e para a troca no começo, na mesma tarefa: nenhum tempo passa no meio.
      const animadas = await page.evaluate(async (nome) => {
        const alvo = [...document.querySelectorAll<HTMLElement>('.topo-escolha button')];
        alvo.find((parte) => parte.textContent === nome)?.click();
        await Promise.resolve();
        const daTroca = document.getAnimations().filter(({ effect }) => {
          const parte = effect instanceof KeyframeEffect ? effect.target : null;
          return parte?.closest('h1');
        });
        const doScript = daTroca.filter((animacao) => !(animacao instanceof CSSTransition));
        for (const animacao of doScript) {
          animacao.pause();
          animacao.currentTime = 0;
        }
        return doScript.length;
      }, ia.nome);
      // Cada letra, sem o espaço, a palavra que entra e a pílula.
      expect(animadas).toBe(`${topo.frase[0]}${ia.palavra}`.replaceAll(' ', '').length + 2);
      // A pílula ainda tem a largura antiga, e a palavra nova não quebra a linha dentro dela.
      const alturaDaPilula = await pilula.evaluate((parte) => parte.clientHeight);
      const altoDaLetra = await pilula.evaluate((parte) =>
        parseFloat(getComputedStyle(parte).fontSize),
      );
      expect(alturaDaPilula).toBeLessThan(altoDaLetra * 1.2);
      expect(Math.abs((await largura()) - antes)).toBeLessThan(1);
      const altura = (seletor: string) =>
        page
          .locator(seletor)
          .first()
          .evaluate((parte) => parte.getBoundingClientRect().y);
      const meio = await altura('.topo-palavra');
      // No começo, a que sai está no lugar, e a que entra, embaixo.
      expect(Math.abs((await altura('.topo-sai i:first-child')) - meio)).toBeLessThan(10);
      expect(await altura('.topo-entra i:first-child')).toBeGreaterThan(meio + 20);
      // Quase no fim, a pílula já tem a largura da palavra nova: não dá um salto quando para.
      await page.evaluate(() => {
        for (const animacao of document.querySelector('.topo-palavra')?.getAnimations() ?? [])
          if (!(animacao instanceof CSSTransition)) animacao.currentTime = 499;
      });
      const quaseNoFim = await largura();
      await page.evaluate(() =>
        document
          .getAnimations()
          .filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity)
          .forEach((parte) => parte.finish()),
      );
      await expect(page.locator('.topo-sai')).toBeHidden();
      expect(Math.abs((await largura()) - quaseNoFim)).toBeLessThan(1);
      expect(Math.abs((await largura()) - antes)).toBeGreaterThan(5);
      expect(Math.abs((await altura('.topo-entra i:first-child')) - meio)).toBeLessThan(10);
    });

    test('R-07: de 560 a 899 px, os botões vêm logo depois da etiqueta, sem um vão', async ({
      page,
    }) => {
      await semMovimento(page);
      await page.goto(caminho);
      const vaos: number[] = [];
      for (const width of [560, 600, 768, 899]) {
        await page.setViewportSize({ width, height: 800 });
        vaos.push(
          await page.evaluate(() => {
            const caixa = (seletor: string) =>
              document.querySelector(seletor)?.getBoundingClientRect() ?? new DOMRect(0, NaN);
            return Math.round(caixa('.topo-escolha').top - caixa('.topo-etiqueta').bottom);
          }),
        );
      }
      expect(vaos).toEqual(Array(4).fill(18));
    });

    test('R-07: cada serviço mostra só a tela dele, inteira', async ({ page }) => {
      await semMovimento(page);
      await page.goto(caminho);
      const aVista = page.locator('.topo-tela').filter({ visible: true });
      await expect(aVista).toHaveClass('topo-tela topo-tela-ia');
      const telas = ['ia', 'auto', 'sistema', 'atendimento', 'site'];
      for (const [i, nome] of nomes.entries()) {
        await botao(page, nome).click();
        await expect(aVista).toHaveClass(`topo-tela topo-tela-${telas[i]}`);
        await expect(aVista).toHaveCSS('opacity', '1');
        const textosDaTela = aVista.locator('.tela').getByText(/./).filter({ visible: true });
        await expect(textosDaTela.first()).toBeVisible();
      }
    });

    test('R-07: a passagem mostra os cinco, volta à frase do começo e não recomeça', async ({
      page,
      guarda,
    }) => {
      await page.clock.install();
      await page.goto(caminho);
      await pararORelogio(page);
      await page.evaluate(() => document.fonts.ready);
      const frase = page.locator('.topo-entra');
      const vistas: (string | null)[] = [];
      // Sem o relógio parado, a passagem levaria 20 s. Cada volta é de menos de um passo.
      await expect(async () => {
        await page.clock.runFor(1700);
        const agora = await frase.textContent();
        if (agora !== (vistas.at(-1) ?? topo.frase[0])) vistas.push(agora);
        expect(vistas).toHaveLength(6);
      }).toPass({ intervals: [50], timeout: 25_000 });
      expect(vistas).toEqual([...servicos.map(({ palavra }) => palavra), topo.frase[0]]);
      await expect(page.locator('.topo-escolha [aria-pressed="true"]')).toHaveCount(0);
      await page.clock.runFor(30_000);
      await expect(frase).toHaveText(topo.frase[0]);
      // O que a passagem inteira pediu também passa pela guarda.
      expect(await guarda.recolher()).toEqual([]);
    });

    test('R-07: um clique na foto para a passagem na frase que está na tela', async ({ page }) => {
      await page.clock.install();
      await page.goto(caminho);
      await pararORelogio(page);
      const frase = page.locator('.topo-entra');
      await expect(async () => {
        await page.clock.runFor(1700);
        expect(await frase.textContent()).toBe(ia.palavra);
      }).toPass({ intervals: [50], timeout: 15_000 });
      await page.locator('.topo-disco').click();
      await page.clock.runFor(30_000);
      await expect(frase).toHaveText(ia.palavra);
    });

    test('R-07, R-14: chegar aos botões pelo teclado para a passagem', async ({
      page,
      browserName,
    }) => {
      await page.clock.install();
      await page.goto(caminho);
      await pararORelogio(page);
      const frase = page.locator('.topo-entra');
      await expect(async () => {
        await page.clock.runFor(1700);
        expect(await frase.textContent()).toBe(ia.palavra);
      }).toPass({ intervals: [50], timeout: 15_000 });
      await page.locator('.topo .botao').focus();
      await page.keyboard.press(tab(browserName));
      await expect(botao(page, ia.nome)).toBeFocused();
      await page.clock.runFor(30_000);
      await expect(frase).toHaveText(ia.palavra);
    });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-07: aparece a frase do começo, com a foto e a tela da IA, sem os botões, que não fariam nada', async ({
        page,
      }) => {
        await page.goto(caminho);
        await expect(page.locator('.topo-palavra')).toHaveText(topo.frase[0]);
        await expect(page.locator('.topo-palavra')).toBeVisible();
        await expect(page.getByRole('img', { name: topo.foto })).toBeVisible();
        await expect(page.locator('.topo .bot')).toBeVisible();
        await expect(page.locator('.topo-tela').filter({ visible: true })).toHaveClass(
          'topo-tela topo-tela-ia',
        );
        await expect(page.locator('.topo-escolha')).toBeHidden();
      });
    });
  });
}

// As duas medidas que os testes de cima usam acusam o defeito, posto aqui de propósito.
test('R-07: a etiqueta em cima do rosto é acusada', async ({ page }) => {
  await semMovimento(page);
  await page.goto('/');
  expect(await sobreORosto(page)).toEqual([]);
  await page.locator('.topo-etiqueta').evaluate((etiqueta) => {
    const disco = document.querySelector('.topo-disco')?.getBoundingClientRect();
    const { x, y, width } = etiqueta.getBoundingClientRect();
    if (!disco) throw new Error('falta o disco');
    const ate = { x: disco.x + disco.width * 0.6 - width / 2, y: disco.y + disco.height * 0.4 };
    etiqueta.style.translate = `${ate.x - x}px ${ate.y - y}px`;
  });
  expect(await sobreORosto(page)).toEqual([expect.stringContaining('topo-etiqueta')]);
});

test('R-07: o notebook em cima de um botão é acusado', async ({ page }) => {
  await semMovimento(page);
  await page.goto('/');
  expect(await cobertos(page)).toEqual([]);
  await page.locator('.topo-tela-ia').evaluate((tela) => {
    const alvo = document.querySelector('.topo-escolha button')?.getBoundingClientRect();
    const notebook = tela.querySelector('.notebook')?.getBoundingClientRect();
    if (!alvo || !notebook) throw new Error('falta o botão ou o notebook');
    tela.style.translate = `${alvo.x - notebook.x}px ${alvo.y - notebook.y}px`;
  });
  expect(await cobertos(page)).toContainEqual(expect.stringMatching(/: IA$/));
});

// O alto contraste tira o fundo e a sombra.
test('R-14: no alto contraste, o escolhido tem borda, também com o foco', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const corDaBorda = (nome: string) =>
    botao(page, nome).evaluate((parte) => getComputedStyle(parte).borderTopColor);
  await botao(page, 'IA').click();
  await botao(page, 'IA').focus();
  await expect(botao(page, 'IA')).toHaveCSS('border-top-width', '4px');
  expect(await corDaBorda('IA')).not.toBe(await corDaBorda('Sistema'));
  await expect(botao(page, 'Sistema')).toHaveCSS('outline', /1px/);
});

const CLARO = { comContorno: ['Sistema', 'Site'], borda: 'rgb(163, 150, 138)' };
const ESCURO = { comContorno: ['IA'], borda: 'rgb(125, 113, 104)' };
for (const { tema, comContorno, borda } of [
  { tema: 'claro', ...CLARO },
  { tema: 'escuro', ...ESCURO },
] as const)
  test(`R-14, R-18: no tema ${tema}, o escolhido tem 3:1 com o fundo na cor ou no contorno`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await escolherTema(page, tema);
    // A borda dos que não estão escolhidos, no começo todos eles.
    for (const nome of ['IA', 'Site'])
      await expect(botao(page, nome)).toHaveCSS(
        'box-shadow',
        new RegExp(borda.replace(/[()]/g, '\\$&')),
      );
    const achados: { nome: string; contraste: number; contornado: boolean }[] = [];
    for (const nome of ['IA', 'Automação', 'Sistema', 'Atendimento', 'Site']) {
      await botao(page, nome).click();
      achados.push(
        await botao(page, nome).evaluate((parte) => {
          const luz = (cor: string) => {
            const canais = (cor.match(/[\d.]+/g) ?? []).slice(0, 3).map((canal) => {
              const parcela = Number(canal) / 255;
              return parcela <= 0.04045 ? parcela / 12.92 : ((parcela + 0.055) / 1.055) ** 2.4;
            });
            const [r = 0, g = 0, b = 0] = canais;
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const contra = (a: string, b: string) => {
            const [menor = 0, maior = 0] = [luz(a), luz(b)].sort((x, y) => x - y);
            return (maior + 0.05) / (menor + 0.05);
          };
          const papel = getComputedStyle(document.body).backgroundColor;
          const { backgroundColor, boxShadow } = getComputedStyle(parte);
          const contorno = /rgb\([^)]*\)/.exec(boxShadow)?.[0];
          return {
            nome: parte.textContent,
            contraste: contra(contorno ?? backgroundColor, papel),
            contornado: contorno !== undefined,
          };
        }),
      );
    }
    expect(achados.filter(({ contraste }) => contraste < 3)).toEqual([]);
    expect(achados.filter(({ contornado }) => contornado).map(({ nome }) => nome)).toEqual(
      comContorno,
    );
  });

test('R-14: com movimento reduzido, a escolha troca tudo sem animar', async ({ page }) => {
  await semMovimento(page);
  await page.goto('/');
  await botao(page, 'Automação').click();
  await expect(page.locator('.topo-entra')).toHaveText('A automação certa');
  await expect(page.locator('.topo-sai')).toBeHidden();
  expect(await animacoes(page)).toBe(0);
  await expect(page.locator('.topo .bot')).not.toHaveAttribute('style', /--altura: [1-9]/);
});

test('R-07: só a foto da tela escolhida é pedida', async ({ page }) => {
  await semMovimento(page);
  const pedidas: string[] = [];
  page.on('request', (pedido) => pedidas.push(new URL(pedido.url()).pathname));
  await page.goto('/', { waitUntil: 'networkidle' });
  // As outras seções têm as fotos delas, pedidas quando a pessoa chega perto.
  const doTopo = await page
    .locator('.topo-tela img')
    .evaluateAll((fotos) => fotos.map((foto) => foto.getAttribute('src') ?? ''));
  expect(doTopo).not.toEqual([]);
  const doTopoPedidas = () => pedidas.filter((pedida) => doTopo.includes(pedida));
  expect(doTopoPedidas()).toEqual([]);
  await botao(page, 'Site').click();
  await expect.poll(() => doTopoPedidas().length).toBeGreaterThan(0);
});

for (const { width, height, arquivo } of [
  // Em janela baixa, quem limita o disco é a altura: a foto tem 355 px de largura.
  { width: 1920, height: 600, arquivo: '/foto-topo-480.webp' },
  { width: 1920, height: 1080, arquivo: '/foto-topo-640.webp' },
])
  test(`R-07: a ${width} × ${height}, a foto pedida é a do tamanho do disco`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const pedida = page.locator('.topo .foto');
    await expect
      .poll(() => pedida.evaluate((foto: HTMLImageElement) => new URL(foto.currentSrc).pathname))
      .toBe(arquivo);
  });

test('R-07: a tela que sai esmaece com o conteúdo dela', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await pararORelogio(page);
  await page.evaluate(() => document.fonts.ready);
  // No meio da saída, na mesma tarefa da escolha: nenhum tempo passa.
  const saida = await page.evaluate(async () => {
    document.querySelectorAll<HTMLElement>('.topo-escolha button')[1]?.click();
    await Promise.resolve();
    const antiga = document.querySelector('.topo-tela-ia');
    if (!antiga) throw new Error('falta a tela da IA');
    for (const animacao of antiga.getAnimations()) {
      animacao.pause();
      animacao.currentTime = 100;
    }
    const conteudo = [...antiga.querySelectorAll('.tela *')];
    return {
      opacidade: Number(getComputedStyle(antiga).opacity),
      aVista: conteudo.some((parte) => parte.checkVisibility({ visibilityProperty: true })),
    };
  });
  expect(saida.opacidade).toBeGreaterThan(0);
  expect(saida.opacidade).toBeLessThan(1);
  expect(saida.aVista).toBe(true);
});

// Quem volta de outra página continua onde estava. Quem recarrega recomeça do topo: abertura.spec.ts.
test('voltar pelo histórico ao meio da página não a leva ao topo', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
  // O WebKit só guarda o lugar um pouco depois de a rolagem parar.
  await page.evaluate(() => new Promise((pronto) => setTimeout(pronto, 500)));
  await page.goto('/404.html');
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
});

for (const { width, parte } of [
  // Até 559 px, o disco é o cartão, mais largo.
  { width: 390, parte: 0.334 },
  { width: 768, parte: 0.45 },
  { width: 900, parte: 0.471 },
])
  test(`R-07: a ${width} px, a tela do notebook ocupa do disco a parte do desenho aprovado`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1024 });
    await page.goto('/');
    const medida = await page.locator('.topo-disco').evaluate((disco) => {
      const tela = document.querySelector('.topo-tela[data-escolhida="true"] .tela-de-notebook');
      return (tela?.getBoundingClientRect().width ?? NaN) / disco.getBoundingClientRect().width;
    });
    expect(Math.abs(medida - parte)).toBeLessThanOrEqual(0.002);
  });

for (const caminho of ['/', '/en/'])
  for (const width of [560, 768, 899])
    test(`R-07: em ${caminho}, a ${width} px, os botões ficam numa fila, à direita, embaixo do disco`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1024 });
      await page.goto(caminho);
      await expect(page.locator('.topo-disco')).toHaveCSS('border-radius', '50%');
      const { botoes, disco } = await cartao(page);
      expect(porFila(botoes)).toEqual([5]);
      expect(Math.max(...botoes.map(({ right }) => right))).toBeCloseTo(disco.right, 0);
    });

test('R-07: o toque no topo não pisca a seção, e os botões dela ainda piscam', async ({ page }) => {
  await page.goto('/');
  // Num motor sem esse destaque, as quatro cores saem vazias.
  const { secao, nenhuma, acao, servico, doMenu } = await page.evaluate(() => {
    const destaque = (parte: Element | null) =>
      parte && getComputedStyle(parte).getPropertyValue('-webkit-tap-highlight-color');
    const semDestaque = document.createElement('p');
    semDestaque.style.setProperty('-webkit-tap-highlight-color', 'transparent');
    document.body.append(semDestaque);
    return {
      secao: destaque(document.querySelector('.topo')),
      nenhuma: destaque(semDestaque),
      acao: destaque(document.querySelector('.topo .botao')),
      servico: destaque(document.querySelector('.topo-escolha button')),
      doMenu: destaque(document.querySelector('.cabecalho-menu > button')),
    };
  });
  expect(secao).toBe(nenhuma);
  expect([acao, servico]).toEqual([doMenu, doMenu]);
});

test('no papel, a palavra sai na cor do texto, e os botões não saem', async ({ page }) => {
  await semMovimento(page);
  await page.goto('/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.topo-palavra')).toHaveCSS('color', 'rgb(27, 22, 19)');
  await expect(page.locator('.topo-palavra')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.topo-escolha')).toBeHidden();
});

const altura = (page: Page) =>
  page.locator('.topo .bot').evaluate((bot) => bot.style.getPropertyValue('--altura'));

for (const { width, menor, maior } of [
  // O impulso de 200 sobe 12 px; o de 400, 47.
  { width: 360, menor: 8, maior: 13 },
  { width: 1280, menor: 40, maior: 49 },
]) {
  test(`R-07: a escolha faz o bot pular, a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install();
    await page.goto('/');
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.locator('.topo-disco').scrollIntoViewIfNeeded();
    // O laço só anda depois de o navegador avisar que a cena está na tela.
    await expect
      .poll(
        async () => {
          await page.keyboard.press('Shift');
          await page.clock.runFor(50);
          return altura(page);
        },
        // A passagem também faz o bot pular: o pulo dela precisa acabar antes.
        { intervals: [50] },
      )
      .toBe('0.0');
    await botao(page, 'Site').dispatchEvent('click');
    await page.clock.runFor(width === 360 ? 120 : 235);
    expect(Number(await altura(page))).toBeGreaterThan(menor);
    expect(Number(await altura(page))).toBeLessThan(maior);
  });
}

test('R-06: de 560 px em diante, o bot fica parado no ombro do disco, à esquerda da foto', async ({
  page,
}) => {
  await semMovimento(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  const bot = await page.locator('.topo .bot svg').boundingBox();
  const disco = await page.locator('.topo-disco').boundingBox();
  if (!bot || !disco) throw new Error('falta o bot ou o disco');
  expect(Math.abs(bot.x + bot.width / 2 - disco.x - disco.width * 0.17)).toBeLessThan(1);
  expect(Math.abs(bot.y + bot.height - disco.y - disco.height * 0.124 - 2)).toBeLessThan(1);
});

for (const width of [390, 1280])
  test(`R-06: a ${width} px, sem o ponteiro por perto, o bot olha para o rosto`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const bot = await page.locator('.topo .bot').boundingBox();
    const disco = await page.locator('.topo-disco').boundingBox();
    if (!bot || !disco) throw new Error('falta o bot ou o disco');
    const x = disco.x + disco.width * 0.6 - bot.x - bot.width / 2;
    const y = disco.y + disco.height * 0.4 - bot.y - bot.height / 2;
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
