// Os aparelhos com telas vivas (R-07, R-15), em duas páginas de teste que não vão para o visitante: a
// de todas as telas da lista e a dos exemplos do contrato.
import { globSync, readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import sharp from 'sharp';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/bancada';
import { GRUPOS_DE_TELAS } from './apoio/grupos';
import {
  acharTelas,
  caixasDasFotos,
  cores,
  folgas,
  LARGURAS,
  lerTextos,
  medirGrafico,
} from './apoio/medir-aparelhos';

test('R-15: nenhum arquivo de JavaScript do site traz uma tela', async () => {
  const arquivos = globSync('dist/assets/*.js');
  expect(arquivos.length).toBeGreaterThan(0);
  expect(await acharTelas(arquivos.map((arquivo) => readFileSync(arquivo, 'utf8')).join())).toEqual(
    [],
  );
});

// A única parte das telas em outra letra: o trecho de código da continuação de projeto.
const CODIGO = ':is(.tela-segue .tela-segue-codigo, .tela-segue .tela-segue-codigo *)';
const FORA_DO_CODIGO = `:is(.tela, .tela *):not(${CODIGO})`;
const LARGURA_FIXA = 'ui-monospace, Menlo, monospace';
const fontesDe = (page: Page, seletor: string) =>
  page
    .locator(seletor)
    .evaluateAll((partes) => [
      ...new Set(partes.map((parte) => getComputedStyle(parte).fontFamily)),
    ]);

/** O contraste da letra branca com o ponto mais claro atrás do texto, pela conta da WCAG. */
async function contrasteDoBranco(texto: Locator) {
  const { data } = await sharp(await texto.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const luz = (parte = 0) =>
    parte / 255 <= 0.04045 ? parte / 255 / 12.92 : ((parte / 255 + 0.055) / 1.055) ** 2.4;
  let maisClaro = 0;
  for (let i = 0; i < data.length; i += 3)
    maisClaro = Math.max(
      maisClaro,
      0.2126 * luz(data[i]) + 0.7152 * luz(data[i + 1]) + 0.0722 * luz(data[i + 2]),
    );
  return 1.05 / (maisClaro + 0.05);
}

/** R-14: nada nos aparelhos recebe foco, e o axe não acusa. */
async function conferirAcessibilidade(page: Page) {
  const focaveis = ':is(a, button, input, select, textarea, summary, [tabindex])';
  await expect(page.locator(`.aparelho ${focaveis}`)).toHaveCount(0);
  expect(await violacoesDoAxe(page)).toEqual([]);
}

for (const telas of GRUPOS_DE_TELAS)
  test.describe(`com as telas ${telas.join(', ')}`, () => {
    test.use({ nomeDaBancada: 'dos-aparelhos', telasDaBancada: telas });

    test('R-14: nada nos aparelhos recebe foco, e o axe não acusa', async ({
      page,
      abrirBancada,
    }) => {
      await abrirBancada();
      await expect(page.getByRole('main')).toHaveAttribute('data-telas', telas.join(' '));
      // Cada uma nas duas línguas.
      await expect(page.locator('.bancada-tela > .aparelho')).toHaveCount(telas.length * 2);
      await conferirAcessibilidade(page);
    });
  });

for (const nomeDaBancada of ['dos-aparelhos', 'dos-exemplos'] as const) {
  test.describe(`na bancada ${nomeDaBancada}`, () => {
    test.use({ nomeDaBancada });

    test('R-15: o desenho encolhe com o lugar e não sai dele, de 320 a 1920 px', async ({
      page,
      abrirBancada,
    }) => {
      await abrirBancada();
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 800 });
        const medidas = await folgas(page);
        expect(medidas.length).toBeGreaterThan(0);
        expect(Math.max(...medidas), `${width} px`).toBeLessThan(1);
      }
    });

    test('R-15: todo texto aparece inteiro, menos o declarado, de 320 a 1920 px', async ({
      page,
      abrirBancada,
    }) => {
      await abrirBancada();
      for (const width of LARGURAS)
        expect(await lerTextos(page, width), `${width} px`).toEqual({
          sumidos: [],
          cortados: [],
          vazias: [],
        });
    });

    test('R-15: as telas usam a fonte do site', async ({ page, abrirBancada }) => {
      await abrirBancada();
      expect(await fontesDe(page, FORA_DO_CODIGO)).toEqual([
        await page.evaluate(() => getComputedStyle(document.body).fontFamily),
      ]);
    });

    test('R-15: o JavaScript da página não traz nenhuma tela', async ({ page, abrirBancada }) => {
      const script = page.waitForResponse('/bancada/script.js');
      await abrirBancada();
      expect(await acharTelas(await (await script).text())).toEqual([]);
    });

    test('R-15: a foto ocupa a mesma caixa antes e depois de chegar', async ({
      page,
      abrirBancada,
    }) => {
      let soltar = () => {};
      const solta = new Promise<void>((pronto) => (soltar = pronto));
      await page.route('/telas/*', async (rota) => {
        await solta;
        await rota.continue();
      });
      // As fotos estão presas, e o WebKit só termina de carregar a página com a que já aparece.
      await abrirBancada('domcontentloaded');
      const antes = await caixasDasFotos(page);
      soltar();
      await page.locator('.aparelho img').evaluateAll((fotos) =>
        Promise.all(
          (fotos as HTMLImageElement[]).map((foto) => {
            foto.loading = 'eager';
            return foto.decode();
          }),
        ),
      );
      expect(await caixasDasFotos(page)).toEqual(antes);
    });

    test('R-15: os aparelhos não vão para o papel', async ({ page, abrirBancada }) => {
      await abrirBancada();
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('.aparelho').filter({ visible: true })).toHaveCount(0);
    });

    test('R-18: as telas ficam claras no tema escuro, do aparelho e do botão', async ({
      page,
      abrirBancada,
    }) => {
      const fundo = page.locator('body');
      const [claro, escuro] = ['rgb(251, 247, 240)', 'rgb(27, 22, 19)'];
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await abrirBancada();
      await expect(fundo).toHaveCSS('background-color', claro);
      const noClaro = await cores(page);
      expect(noClaro.join()).toContain(' light: rgb(247, 242, 234)');
      await page.emulateMedia({ colorScheme: 'dark' });
      await expect(fundo).toHaveCSS('background-color', escuro);
      expect(await cores(page)).toEqual(noClaro);
      await page.emulateMedia({ colorScheme: 'light' });
      await expect(fundo).toHaveCSS('background-color', claro);
      await page.getByRole('button', { name: pt.temaEscuro }).click();
      await expect(fundo).toHaveCSS('background-color', escuro);
      expect(await cores(page)).toEqual(noClaro);
    });
  });
}

test.describe('com todas as telas da lista', () => {
  test.use({ nomeDaBancada: 'dos-aparelhos' });

  test('R-14: o leitor de tela ignora os aparelhos', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - main:
        - /children: equal
        - heading "Bancada dos aparelhos" [level=1]
        - button "0 cliques"
    `);
  });

  test('R-15: o menu e o terceiro cartão de um site somem no celular e aparecem no computador', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    const site = page.locator('.tela-pronto').first();
    const detalhes = [site.locator('.tela-pagina-menu'), site.locator('.tela-cartao').nth(2)];
    await page.setViewportSize({ width: 360, height: 640 });
    await site.scrollIntoViewIfNeeded();
    await expect(site.locator('.tela-cartao').nth(1)).toBeVisible();
    for (const detalhe of detalhes) await expect(detalhe).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const detalhe of detalhes) await expect(detalhe).toBeVisible();
  });

  test('R-15: o que é detalhe na oficina e na produção some no celular e aparece no computador', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    const oficina = page.locator('.tela-oficina').first();
    const producao = page.locator('.tela-producao').first();
    const detalhes = [
      oficina.locator('.tela-oficina-patio > :nth-child(3)'),
      oficina.locator('.tela-oficina-falta'),
      producao.locator('.tela-producao-etapas'),
    ];
    await page.setViewportSize({ width: 360, height: 640 });
    await expect(oficina.locator('.tela-oficina-patio > :nth-child(2)')).toBeVisible();
    await expect(producao.locator('.tela-producao-grafico')).toBeVisible();
    for (const detalhe of detalhes) await expect(detalhe).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const detalhe of detalhes) await expect(detalhe).toBeVisible();
  });

  test('R-15: cada hora da produção fica embaixo do ponto dela no gráfico', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    const grafico = page.locator('.tela-producao-grafico').first();
    await grafico.scrollIntoViewIfNeeded();
    const desvios = await grafico.evaluate((lugar) => {
      const linha = lugar.querySelector<SVGPathElement>('.tela-producao-linha');
      const escala = linha?.getScreenCTM();
      const pontos = linha?.getAttribute('d')?.match(/[\d.]+(?= )/g) ?? [];
      return [...lugar.querySelectorAll('.tela-producao-horas > span')].map((hora, i) => {
        const { left, width } = hora.getBoundingClientRect();
        const doPonto = Number(pontos[i]) * (escala?.a ?? NaN) + (escala?.e ?? NaN);
        return Math.abs(left + width / 2 - doPonto);
      });
    });
    expect(desvios).toHaveLength(7);
    expect(Math.max(...desvios)).toBeLessThan(1);
  });

  test('R-15: na melhora, o monitor antigo fica atrás do notebook', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    const vidro = page.locator('.tela-melhora-antes').first();
    await vidro.scrollIntoViewIfNeeded();
    const naFrente = await vidro.evaluate((antes) => {
      const aparelho = antes.closest<HTMLElement>('.aparelho');
      const notebook = aparelho?.querySelector('.notebook-melhora');
      if (!aparelho || !notebook) throw new Error('a melhora não tem o notebook');
      // O desenho deixa o clique passar, e o elementFromPoint não o veria.
      aparelho.style.pointerEvents = 'auto';
      const { right, top, height } = antes.getBoundingClientRect();
      const { left } = notebook.getBoundingClientRect();
      // No meio da faixa em que as caixas do vidro e do notebook se sobrepõem.
      const parte = document.elementFromPoint((left + right) / 2, top + height / 2);
      return { sobrepostos: left < right, notebook: notebook.contains(parte) };
    });
    expect(naFrente).toEqual({ sobrepostos: true, notebook: true });
  });

  test('R-15: o trecho de código usa a letra de largura fixa do sistema', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    expect(await fontesDe(page, CODIGO)).toEqual([LARGURA_FIXA]);
  });

  test('R-15: a letra do código em outra tela é acusada', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await page
      .locator('.tela-suporte .tela-subtitulo')
      .first()
      .evaluate((titulo) => titulo.classList.add('tela-segue-codigo'));
    expect(await fontesDe(page, FORA_DO_CODIGO)).toContain(LARGURA_FIXA);
  });

  test('R-15: em toda conversa, o campo de escrever aparece inteiro, acima da barra do celular', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    const sobras = await page.locator('.tela-de-celular:has(.tela-conversa)').evaluateAll((telas) =>
      telas.map((tela) => {
        const campo = tela.querySelector('.tela-conversa-escrever > span');
        const barra = getComputedStyle(tela, '::after');
        // Em medidas da tela por dentro, sem a escala do aparelho.
        const escala = tela.getBoundingClientRect().height / (tela as HTMLElement).offsetHeight;
        const doCampoAoFim =
          tela.getBoundingClientRect().bottom - (campo?.getBoundingClientRect().bottom ?? NaN);
        return doCampoAoFim / escala - parseFloat(barra.bottom) - parseFloat(barra.height);
      }),
    );
    expect(sobras.length).toBeGreaterThanOrEqual(6);
    expect(Math.min(...sobras)).toBeGreaterThanOrEqual(0);
  });

  test('R-07: a seção muda de estado, e a tela continua a mesma', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    const tela = await page.locator('.tela').first().elementHandle();
    await page.locator('.bancada-botao').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('.bancada-botao')).toHaveText(/^1 cliques/);
    expect(await tela?.evaluate((elemento) => elemento.isConnected)).toBe(true);
  });

  for (const { peca, seletor, grande = 768, pequena = 360 } of [
    { peca: 'o menu', seletor: '.tela-sistema .tela-menu' },
    { peca: 'a busca', seletor: '.tela-sistema .tela-busca' },
    {
      peca: 'o terceiro indicador',
      seletor: '.tela-sistema .tela-indicadores > :nth-child(3)',
    },
    { peca: 'o filtro Entregues', seletor: '.tela-sistema-filtros > :nth-child(4)' },
    { peca: 'o botão Filtrar', seletor: '.tela-sistema-filtrar' },
    { peca: 'a coluna dos itens', seletor: '.tela-sistema-itens' },
    {
      peca: 'a coluna da data',
      seletor: '.tela-sistema-data:not(:empty)',
      grande: 1920,
      pequena: 768,
    },
    { peca: 'o cartão das vendas por canal', seletor: '.tela-painel-canais' },
    { peca: 'o menu do site', seletor: '.tela-site .tela-pagina-menu' },
    {
      peca: 'o terceiro produto do site',
      seletor: '.tela-site .tela-pagina-cartoes > :nth-child(3)',
    },
    { peca: 'a coluna da origem', seletor: '.tela-integra-origem' },
  ])
    test(`R-15: ${peca} aparece com ${grande} px e sai com ${pequena} px`, async ({
      page,
      abrirBancada,
    }) => {
      await abrirBancada();
      // Em toda tela que mostra a peça, nas duas línguas.
      const visiveis = page.locator(seletor).filter({ visible: true });
      // O notebook da melhora é sempre estreito, e nele a peça não aparece em largura nenhuma.
      const quantas = await page
        .locator('.aparelho:not(:has(.notebook-melhora))')
        .locator(seletor)
        .count();
      expect(quantas).toBeGreaterThanOrEqual(2);
      await page.setViewportSize({ width: grande, height: 800 });
      await expect(visiveis).toHaveCount(quantas);
      await page.setViewportSize({ width: pequena, height: 800 });
      await expect(visiveis).toHaveCount(0);
    });

  for (const width of [320, 1280])
    test(`R-15: no painel com ${width} px, os dias, o balão e a escala combinam com as colunas`, async ({
      page,
      abrirBancada,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await abrirBancada();
      const graficos = page.locator('.tela-painel-grafico');
      await expect(graficos).toHaveCount(2);
      for (const grafico of await graficos.all()) {
        await grafico.scrollIntoViewIfNeeded();
        const { fugaDosDias, fugaDoBalao, maiorNaEscala } = await grafico.evaluate(medirGrafico);
        // Em larguras de coluna: a letra não sai do meio dela.
        expect(fugaDosDias).toHaveLength(7);
        expect(Math.max(...fugaDosDias)).toBeLessThan(0.1);
        expect(fugaDoBalao).toBeLessThan(0.1);
        // A maior venda, lida pela altura da coluna entre os números da escala.
        expect(Math.abs(maiorNaEscala - 2980)).toBeLessThan(60);
      }
    });

  // O React não recebe o clique dado dentro de uma ilha que ele não assumiu.
  test('R-07: o clique em cima do aparelho chega à seção', async ({ page, abrirBancada }) => {
    await abrirBancada();
    const meio = await page.locator('.tela').first().boundingBox();
    if (!meio) throw new Error('não há tela');
    await page.mouse.click(meio.x + meio.width / 2, meio.y + meio.height / 2);
    await expect(page.locator('.bancada-botao')).toHaveText(/^1 cliques/);
  });
});

test.describe('os fluxos da automação', () => {
  test.use({ nomeDaBancada: 'dos-aparelhos' });

  /** Põe as classes em volta da tela em português, como a seção faz. */
  const por = (page: Page, ...classes: string[]) =>
    page.locator('.bancada-tela:has(.tela-auto)').evaluate((lugar, nomes) => {
      lugar.classList.add(...nomes);
      lugar.scrollIntoView();
    }, classes);
  const tirar = (page: Page, classe: string) =>
    page
      .locator('.bancada-tela:has(.tela-auto)')
      .evaluate((lugar, nome) => lugar.classList.remove(nome), classe);
  const fluxos = (page: Page) => page.locator('.tela-auto').first().locator('.tela-auto-fluxo');
  const pedido = (page: Page) => fluxos(page).and(page.locator('.tela-auto-laranja'));
  const opacidades = (partes: Locator) =>
    partes.evaluateAll((todas) => todas.map((parte) => getComputedStyle(parte).opacity));
  /** Quanto se vê do certo de cada passo: 1 é feito. */
  const feitos = (fluxo: Locator) => opacidades(fluxo.locator('.tela-auto-bola > :last-child'));
  /** As animações de cada um dos quatro fluxos. */
  const animacoes = (page: Page) =>
    fluxos(page).evaluateAll((todos) =>
      todos.map((fluxo) =>
        fluxo.getAnimations().map((anda) => ({
          estado: anda.playState,
          atraso: anda.effect?.getTiming().delay,
          tempo: Number(anda.currentTime),
        })),
      ),
    );
  const estados = async (page: Page) =>
    (await animacoes(page)).map((doFluxo) => doFluxo.map(({ estado }) => estado));
  const quatro = <T>(valor: T) => Array.from({ length: 4 }, () => valor);

  /** Os quatro fluxos sem animação, com os quatro passos feitos. */
  async function esperarCompletos(page: Page) {
    expect(await animacoes(page)).toEqual(quatro([]));
    expect(await feitos(fluxos(page))).toEqual(Array.from({ length: 16 }, () => '1'));
    expect(await opacidades(fluxos(page).locator('.tela-auto-antes'))).toEqual(
      Array.from({ length: 12 }, () => '0'),
    );
  }

  test('R-08: parados, os quatro fluxos estão completos', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await por(page);
    await esperarCompletos(page);
    // Os círculos e os fios têm cor: sem a conta dos passos, eles somem.
    const fundos = await fluxos(page)
      .locator('.tela-auto-passo')
      .evaluateAll((passos) =>
        passos.flatMap((passo) => [
          getComputedStyle(passo.querySelector('.tela-auto-bola') ?? passo).backgroundColor,
          ...(passo.previousElementSibling
            ? [getComputedStyle(passo, '::before').backgroundColor]
            : []),
        ]),
      );
    expect(fundos).toHaveLength(28);
    expect(fundos).not.toContain('rgba(0, 0, 0, 0)');
  });

  test('R-08: andando, um passo puxa o outro, e o estado acompanha', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    await por(page, 'fluxos-andando');
    // Para no meio do terceiro passo, a 2,5 s do começo do segundo ciclo.
    await pedido(page).evaluate((fluxo) => {
      const [anda] = fluxo.getAnimations();
      if (!anda) throw new Error('o fluxo não anda');
      anda.pause();
      const { delay, duration } = anda.effect?.getTiming() ?? {};
      anda.currentTime = 2_500 + Number(duration) + Number(delay);
    });
    await expect.poll(() => feitos(pedido(page))).toEqual(['1', '1', '0', '0']);
    // O último passo, que é o texto da tela, e os três de antes: só o terceiro aparece.
    expect(await opacidades(pedido(page).locator('.tela-auto-estado > small'))).toEqual([
      '0',
      '0',
      '0',
      '1',
    ]);
  });

  test('R-08: andando, cada um dos quatro fluxos está num ponto diferente', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    await por(page, 'fluxos-andando');
    expect(await estados(page)).toEqual(quatro(['running']));
    const atrasos = (await animacoes(page)).flat().map(({ atraso }) => atraso);
    expect(new Set(atrasos).size).toBe(4);
  });

  test('R-08: pausados, os fluxos param e voltam de onde estavam', async ({
    page,
    abrirBancada,
  }) => {
    // Alguns quadros: o navegador pode ler o tempo um pouco à frente do ponto em que a pausa se firma.
    const FOLGA = 100;
    /** O tempo de cada fluxo, depois que a pausa ou a retomada se firmou. */
    const tempos = async () => {
      await fluxos(page).evaluateAll(async (todos) => {
        await Promise.all(
          todos.flatMap((fluxo) => fluxo.getAnimations().map((anda) => anda.ready)),
        );
      });
      return (await animacoes(page)).flat().map(({ tempo }) => tempo);
    };
    /** O quanto o fluxo que mais voltou andou para trás. */
    const recuo = (antes: number[], depois: number[]) =>
      Math.max(...antes.map((tempo, i) => tempo - (depois[i] ?? -Infinity)));
    await abrirBancada();
    await por(page, 'fluxos-andando');
    // Longe do começo: voltar a ele passa muito da folga.
    await expect.poll(async () => Math.min(...(await tempos()))).toBeGreaterThan(5 * FOLGA);
    const andando = await tempos();
    await por(page, 'fluxos-pausados');
    const parados = await tempos();
    expect(await estados(page)).toEqual(quatro(['paused']));
    expect(recuo(andando, parados)).toBeLessThan(FOLGA);
    await tirar(page, 'fluxos-pausados');
    const retomados = await tempos();
    expect(await estados(page)).toEqual(quatro(['running']));
    expect(recuo(parados, retomados)).toBeLessThan(FOLGA);
  });

  test('R-14: com menos movimento, os fluxos ficam completos', async ({ page, abrirBancada }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrirBancada();
    await por(page, 'fluxos-andando');
    await esperarCompletos(page);
  });
});

test.describe('com os exemplos do contrato', () => {
  test.use({ nomeDaBancada: 'dos-exemplos' });

  test('R-14: nada nos aparelhos recebe foco, e o axe não acusa', async ({
    page,
    abrirBancada,
  }) => {
    await abrirBancada();
    await conferirAcessibilidade(page);
  });

  /** As fotos das telas que o navegador já pediu. Só elas: o Firefox avisa também o ícone da aba. */
  let buscadas: string[];
  test.beforeEach(async ({ page, abrirBancada }) => {
    buscadas = [];
    page.on('request', (pedido) => {
      const { pathname } = new URL(pedido.url());
      if (pathname.startsWith('/telas/')) buscadas.push(pathname);
    });
    await abrirBancada();
  });

  test('R-14: o leitor de tela ignora os aparelhos', async ({ page }) => {
    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - main:
        - /children: equal
        - heading "Bancada dos exemplos" [level=1]
        - button "No notebook" [pressed]
        - button "No celular"
    `);
  });

  test('R-15: a tela pequena perde o detalhe que não cabe', async ({ page }) => {
    const menu = page.locator('.tela-exemplo-menu');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(menu).toBeVisible();
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(menu).toBeHidden();
  });

  test('R-07: a troca mostra a outra tela, volta, e a página não pula', async ({ page }) => {
    const altura = () => page.evaluate(() => document.documentElement.scrollHeight);
    const doNotebook = page.locator('.troca').getByText('Madeira de pinho');
    const doCelular = page.locator('.troca').getByText('Remarcar');
    const antes = await altura();
    await expect(doNotebook).toBeVisible();
    await expect(doCelular).toBeHidden();
    await page.getByRole('button', { name: 'No celular' }).click();
    await expect(doCelular).toBeVisible();
    await expect(doNotebook).toBeHidden();
    expect(await altura()).toBe(antes);
    await page.getByRole('button', { name: 'No notebook' }).click();
    await expect(doNotebook).toBeVisible();
    await expect(doCelular).toBeHidden();
  });

  test('R-15: a tela longe da janela não é montada, e a página não pula quando ela é', async ({
    page,
  }) => {
    const altura = () => page.evaluate(() => document.documentElement.scrollHeight);
    const montado = (seletor: string) =>
      page
        .locator(seletor)
        .evaluate((parte) => parte.checkVisibility({ contentVisibilityAuto: true }));
    const antes = await altura();
    expect(await montado('.troca-ia .tela-ia-pergunta')).toBe(true);
    expect(await montado('.bancada-meio .tela-ia-pergunta')).toBe(false);
    await page.locator('.bancada-meio').scrollIntoViewIfNeeded();
    await expect.poll(() => montado('.bancada-meio .tela-ia-pergunta')).toBe(true);
    expect(await altura()).toBe(antes);
  });

  test('R-15: a foto é buscada antes de a tela entrar na janela, e não na abertura', async ({
    page,
  }) => {
    await page.waitForLoadState('networkidle');
    expect(buscadas).toEqual([]);
    await page
      .locator('.bancada-fim')
      .evaluate((lugar) => scrollBy(0, lugar.getBoundingClientRect().top - innerHeight - 50));
    await expect.poll(() => buscadas).toEqual(['/telas/foto-luminaria.webp']);
    await expect(page.locator('.bancada-fim')).not.toBeInViewport();
  });

  test('R-15: a foto de uma tela escondida na troca só vem quando ela é escolhida', async ({
    page,
  }) => {
    const camada = page.locator('.bancada-fim > *');
    await camada.evaluate((parte: HTMLElement) => {
      parte.dataset.escolhida = 'false';
      parte.scrollIntoView();
    });
    // Tempo de sobra para um pedido que não deveria sair.
    await page.waitForTimeout(500);
    expect(buscadas).toEqual([]);
    await camada.evaluate((parte: HTMLElement) => (parte.dataset.escolhida = 'true'));
    await expect(page.locator('.bancada-fim img')).toHaveJSProperty('naturalWidth', 420);
    await expect(page.getByText('Luminária')).toBeVisible();
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false, nomeDaBancada: 'dos-exemplos' });

  test('R-15: a tela aparece pronta e do tamanho do lugar', async ({ page, abrirBancada }) => {
    await abrirBancada();
    await expect(page.locator('.bancada-fim').getByText('Luminária')).toBeVisible();
    expect(Math.max(...(await folgas(page)))).toBeLessThan(1);
  });
});

test.describe('com a tela pousada', () => {
  // A captura do WebKit põe um estilo na página: tests/tela/apoio/tela.ts.
  test.use({ nomeDaBancada: 'dos-aparelhos', telasDaBancada: ['pousada'], bypassCSP: true });

  test('R-14: a frase branca se lê sobre a foto da pousada', async ({ page, abrirBancada }) => {
    await abrirBancada();
    // Sem as letras, a captura mostra só o que está atrás delas.
    await page.addStyleTag({
      content:
        '.tela-pagina-chamada { color: transparent !important; text-shadow: none !important; }',
    });
    for (const parte of ['.tela-pagina-chamada > b', '.tela-pagina-apoio'])
      for (const texto of await page.locator(`.tela-pousada ${parte}`).all())
        expect(await contrasteDoBranco(texto)).toBeGreaterThanOrEqual(4.5);
  });
});
