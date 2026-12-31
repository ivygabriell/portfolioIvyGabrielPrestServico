// "Como funciona" (R-09), nas duas línguas: a linha presa à rolagem, em pontos fixos, e as quatro
// etapas prontas com movimento reduzido ou sem JavaScript.
import type { Page } from '@playwright/test';
import { linhaNaRolagem } from '../../src/secoes/como-funciona/linha';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { semAbertura } from './apoio/abertura';
import { segurarAviso } from './apoio/aviso';
import { violacoesDoAxe } from './apoio/axe';
import { FOLGA } from './apoio/folga';
import { sobras } from './apoio/sobras';
import { expect, test } from './apoio/tela';

const PAGINAS = [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
];
const TAMANHOS = [
  [320, 640],
  [360, 640],
  [360, 780],
  [390, 780],
  [559, 780],
  [768, 1024],
  [899, 800],
  [900, 700],
  [1280, 720],
  [1920, 1080],
] as const;
/** As janelas mais baixas em que a seção ainda rola: os cantos da lista do como-funciona.css. */
const JANELAS_BAIXAS = {
  'no celular': [
    [320, 620],
    [355, 620],
    [356, 600],
    [383, 600],
    [384, 600],
    [559, 600],
    [899, 600],
  ],
  'no computador': [
    [900, 590],
    [1059, 590],
    [1060, 590],
    [1280, 590],
    [1920, 590],
  ],
} as const;
const secao = (page: Page) => page.locator('#como');

async function abrirRolando(page: Page, caminho = '/') {
  await page.goto(caminho);
  await expect(secao(page)).toHaveAttribute('data-rolando');
  await page.evaluate(() => document.fonts.ready);
}

/** Rola até tantas etapas, de 0 a 3, e espera o desenho do quadro seguinte. */
const irAte = (page: Page, etapas: number) =>
  secao(page).evaluate(async (parte, quanto) => {
    const palco = parte.querySelector('.como-palco')?.clientHeight ?? 0;
    const percurso = parte.clientHeight - palco;
    const topo = parte.getBoundingClientRect().top + scrollY;
    scrollTo({ top: topo + (percurso * quanto) / 3, behavior: 'instant' });
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    for (let i = 0; i < 3; i += 1) await quadro();
    return { topo: parte.getBoundingClientRect().top, altura: palco, percurso };
  }, etapas);

/** O que está desenhado agora: a linha, o bot em relação à ponta dela, os textos e as figuras. */
const desenho = (page: Page) =>
  secao(page).evaluate((parte) => {
    const linhas = [...parte.querySelectorAll<SVGPathElement>('.como-linha')];
    const feitos = linhas.map(
      (linha) => 1 - Math.min(1, parseFloat(getComputedStyle(linha).strokeDashoffset)),
    );
    const ultima = Math.max(
      0,
      feitos.findLastIndex((feito) => feito > 0),
    );
    const linha = linhas[ultima];
    const bot = parte.querySelector('.bot')?.getBoundingClientRect();
    const matriz = linha?.getScreenCTM();
    if (!linha || !bot || !matriz) throw new Error('a seção não está rolando');
    const ponta = linha
      .getPointAtLength((feitos[ultima] ?? 0) * linha.getTotalLength())
      .matrixTransform(matriz);
    return {
      feitos,
      botForaDaPonta: Math.hypot(bot.left + bot.width / 2 - ponta.x, bot.bottom - ponta.y),
      camera: new DOMMatrix(getComputedStyle(parte.querySelector('.como-camera')!).transform).e,
      acesos: parte.querySelectorAll('li[data-acesa]').length,
      cheias: parte.querySelectorAll('li[data-cheia]').length,
    };
  });

/** Os textos, o botão e o bot que se cobrem, só entre o que aparece na tela. */
const cobertos = (page: Page) =>
  secao(page).evaluate((parte) => {
    const caixas = [...parte.querySelectorAll('h2, h3, p, .botao, .bot')]
      .map((elemento) => {
        const alvo = document.createRange();
        alvo.selectNodeContents(elemento);
        const medido = elemento.matches('.botao, .bot') ? elemento : alvo;
        const { left, right, top, bottom } = medido.getBoundingClientRect();
        const nome = elemento.matches('.bot') ? 'bot' : elemento.textContent;
        return { nome, left, right, top, bottom };
      })
      .filter(({ left, right }) => right > 0 && left < innerWidth);
    return caixas.flatMap((a, i) =>
      caixas
        .slice(i + 1)
        .filter(
          (b) =>
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5,
        )
        .map((b) => `${a.nome} e ${b.nome}`),
    );
  });

/** O menor vão, em pixels, da linha de quem já tem algo pronto até as bordas da tela e o que há em volta. */
const vaoDaLinha = (page: Page) =>
  secao(page).evaluate((parte) => {
    const caixa = (elemento: Element) => {
      const alvo = document.createRange();
      alvo.selectNodeContents(elemento);
      return (elemento.matches('.botao, .bot') ? elemento : alvo).getBoundingClientRect();
    };
    const linha = caixa(parte.querySelector('.como-pronto')!);
    const vizinhos = [...parte.querySelectorAll('h2, li h3, li p, .botao, .bot')].map(caixa);
    return Math.min(
      linha.left,
      innerWidth - linha.right,
      innerHeight - linha.bottom,
      ...vizinhos.map((outro) =>
        Math.max(
          outro.left - linha.right,
          linha.left - outro.right,
          outro.top - linha.bottom,
          linha.top - outro.bottom,
        ),
      ),
    );
  });

/** O menor vão, em pixels, entre os textos de duas etapas vizinhas. Negativo, eles se cobrem. */
const vaoEntreEtapas = (page: Page) =>
  secao(page).evaluate(async (parte) => {
    // O desenho se refaz no quadro depois de a janela mudar.
    for (let i = 0; i < 3; i += 1) await new Promise(requestAnimationFrame);
    const etapas = [...parte.querySelectorAll('li')].map((etapa) =>
      [...etapa.querySelectorAll('h3, p')].map((texto) => {
        const alvo = document.createRange();
        alvo.selectNodeContents(texto);
        return alvo.getBoundingClientRect();
      }),
    );
    const vaos = etapas
      .slice(1)
      .flatMap((etapa, i) =>
        (etapas[i] ?? []).flatMap((antes) =>
          etapa
            .filter(({ top, bottom }) => top < antes.bottom && bottom > antes.top)
            .map(({ left }) => left - antes.right),
        ),
      );
    return Math.min(...vaos);
  });

/** Quanto falta, em pixels, do texto da última etapa até a borda da tela. Negativo, ele sai cortado. */
const vaoDoUltimoTexto = (page: Page) =>
  secao(page)
    .locator('li p')
    .last()
    .evaluate((texto) => {
      const letras = document.createRange();
      letras.selectNodeContents(texto);
      return innerWidth - letras.getBoundingClientRect().right;
    });

test('R-09: em pontos fixos da rolagem, a linha, o bot e os textos estão onde a conta diz', async ({
  page,
}) => {
  await abrirRolando(page);
  for (const etapas of [0, 0.4, 0.5, 1, 1.5, 2, 2.6, 3]) {
    const conta = linhaNaRolagem(await irAte(page, etapas));
    const agora = await desenho(page);
    expect(agora, `em ${etapas}`).toMatchObject({
      feitos: conta.desenhado.map((parte) => expect.closeTo(parte, 2)),
      acesos: conta.textos,
      cheias: conta.figuras,
    });
    expect(agora.botForaDaPonta, `bot em ${etapas}`).toBeLessThan(2.5);
  }
});

test('R-09: rolar para trás desfaz o desenho pelo mesmo caminho', async ({ page }) => {
  await abrirRolando(page);
  const ida = [];
  for (const etapas of [0, 0.5, 1.4, 2.5]) {
    await irAte(page, etapas);
    ida.push(await desenho(page));
  }
  await irAte(page, 3);
  const volta = [];
  for (const etapas of [2.5, 1.4, 0.5, 0]) {
    await irAte(page, etapas);
    volta.unshift(await desenho(page));
  }
  expect(volta).toEqual(ida);
});

for (const { caminho, textos } of PAGINAS) {
  const { etapas, pronto } = textos.como;

  for (const [width, height] of TAMANHOS)
    test(`R-09, R-06: em ${caminho}, a ${width}x${height}, nada se cobre em nenhuma etapa`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await abrirRolando(page, caminho);
      for (const etapa of [0, 1, 2, 3]) {
        await irAte(page, etapa);
        expect(await cobertos(page), `etapa ${etapa}`).toEqual([]);
        expect(await vaoDaLinha(page), `etapa ${etapa}`).toBeGreaterThanOrEqual(8);
        await expect(secao(page).locator('h3').nth(etapa)).toBeInViewport({ ratio: 0.99 });
        await expect(secao(page).locator('li p').nth(etapa)).toBeInViewport({ ratio: 0.99 });
        await expect(secao(page).locator('.como-pronto')).toBeInViewport({ ratio: 0.99 });
        await expect(secao(page).locator('.botao')).toBeInViewport({ ratio: 0.99 });
      }
      for (const passagem of [0.5, 1.5, 2.5]) {
        await irAte(page, passagem);
        expect(await cobertos(page), `passagem ${passagem}`).toEqual([]);
      }
    });

  // As janelas vão juntas: abrir a página em cada uma custaria minutos no CI.
  for (const [onde, janelas] of Object.entries(JANELAS_BAIXAS))
    test(`R-09: em ${caminho}, nas janelas baixas ${onde}, a linha de baixo fica à vista e não encosta em nada`, async ({
      page,
    }) => {
      await abrirRolando(page, caminho);
      for (const [width, height] of janelas) {
        const janela = `${width}x${height}`;
        await page.setViewportSize({ width, height });
        for (const etapas of [0, 0.5, 1, 1.5, 2, 2.5, 3]) {
          await irAte(page, etapas);
          expect.soft(await vaoDaLinha(page), `${janela}, em ${etapas}`).toBeGreaterThanOrEqual(8);
        }
        await expect.soft(secao(page), janela).toHaveAttribute('data-rolando');
        await expect
          .soft(secao(page).locator('.como-pronto'), janela)
          .toBeInViewport({ ratio: 0.99 });
      }
    });

  test(`R-09: em ${caminho}, a linha em duas linhas não junta os textos das etapas`, async ({
    page,
  }) => {
    await abrirRolando(page, caminho);
    // Nestas larguras, o desenho divide a tela baixa com a linha.
    for (const [width, height] of [
      [900, 590],
      [900, 600],
      [1024, 590],
      [1059, 590],
      [1059, 680],
    ] as const) {
      await page.setViewportSize({ width, height });
      for (const etapa of [0, 1, 2, 3]) {
        await irAte(page, etapa);
        expect.soft(await cobertos(page), `${width}x${height}, etapa ${etapa}`).toEqual([]);
      }
    }
  });

  test(`R-09: em ${caminho}, em janela baixa e larga, a seção rola com os textos inteiros e separados`, async ({
    page,
  }) => {
    await abrirRolando(page, caminho);
    for (const [width, height] of [
      [900, 600],
      [1059, 600],
      [1060, 600],
      [1180, 600],
      [1280, 600],
      [1280, 633],
      [1366, 607],
      [1366, 625],
      [1366, 657],
      [1440, 660],
      [1536, 650],
      [1536, 680],
      [1920, 600],
      [1920, 640],
      [1920, 700],
    ] as const) {
      await page.setViewportSize({ width, height });
      const janela = `${width}x${height}`;
      await expect.soft
        .poll(() => vaoEntreEtapas(page), { message: janela, timeout: 1_000 })
        .toBeGreaterThanOrEqual(12);
      await expect.soft(secao(page), janela).toHaveAttribute('data-rolando', { timeout: 1_000 });
      await irAte(page, 3);
      expect.soft(await vaoDoUltimoTexto(page), `${janela}, última etapa`).toBeGreaterThan(11);
    }
  });

  test(`R-09, R-14: em ${caminho}, a lista de quatro etapas é a mesma em qualquer ponto`, async ({
    page,
  }) => {
    await abrirRolando(page, caminho);
    const itens = etapas.map(
      ({ nome, texto }) => `
        - listitem:
          - heading "${nome}" [level=3]
          - paragraph: ${texto}`,
    );
    for (const etapa of [0, 1.5, 3]) {
      await irAte(page, etapa);
      await expect(secao(page)).toMatchAriaSnapshot(`
      - heading "${textos.secoes.como}" [level=2]
      - list:${itens.join('')}
      - paragraph: ${pronto.pergunta} ${pronto.resposta}
      - button "${textos.comecar}"
      `);
    }
  });

  test(`R-14: em ${caminho}, o axe não acha nada com o desenho no meio`, async ({ page }) => {
    await abrirRolando(page, caminho);
    await irAte(page, 1);
    expect(await violacoesDoAxe(page)).toEqual([]);
  });

  test(`R-09, R-14: em ${caminho}, com movimento reduzido, as quatro aparecem prontas`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(caminho);
    await secao(page).scrollIntoViewIfNeeded();
    await expect(secao(page)).not.toHaveAttribute('data-rolando');
    expect(await paradas(page)).toEqual(PRONTAS);
    expect(await violacoesDoAxe(page)).toEqual([]);
  });
}

/**
 * Quantas linhas tem cada texto da seção com cada fonte, já carregada em todos os pesos. Cada parágrafo
 * é medido também mais estreito e mais largo, na medida da FOLGA: o que está perto da quebra muda de
 * linhas de um sistema para outro. As fontes vão numa chamada só: cada chamada custa caro no WebKit.
 */
const linhasPorFonte = (page: Page) =>
  secao(page).evaluate(async (parte, folga) => {
    const linhas = (texto: Element) =>
      Math.round(
        texto.getBoundingClientRect().height / parseFloat(getComputedStyle(texto).lineHeight),
      );
    const naLargura = (texto: HTMLElement, largura: number) => {
      texto.style.cssText = `max-width: none; width: ${largura}px`;
      const quantas = linhas(texto);
      texto.style.cssText = '';
      return quantas;
    };
    const com = async (fonte: string) => {
      await Promise.all([400, 800].map((peso) => document.fonts.load(`${peso} 17px "${fonte}"`)));
      document.body.style.fontFamily = `"${fonte}"`;
      // Rolando, a largura dos textos segue a escala, que o script refaz no quadro seguinte.
      for (let i = 0; i < 2; i += 1) await new Promise(requestAnimationFrame);
      return [...parte.querySelectorAll<HTMLElement>('h2, h3, p')].map((texto) => {
        const { width } = texto.getBoundingClientRect();
        const larguras = texto.matches('p') ? [1 - folga, 1 + folga] : [];
        const contas = new Set([
          linhas(texto),
          ...larguras.map((f) => naLargura(texto, width * f)),
        ]);
        return `${texto.textContent}: ${[...contas].join(' ou ')}`;
      });
    };
    return {
      final: await com('Figtree'),
      reserva: await com('Figtree reserva'),
      arial: await com('Arial'),
    };
  }, FOLGA);

// Enquanto a Figtree não chega, o Chromium e o WebKit usam a reserva; o Firefox, a Arial.
for (const caminho of ['/', '/en/'])
  for (const { como, reducedMotion, tamanhos } of [
    {
      como: 'parada, até 373 de largura',
      reducedMotion: 'reduce',
      tamanhos: [320, 328, 330, 340, 341, 345, 346, 351, 355, 356, 360, 373].map(
        (largura) => [largura, 720] as const,
      ),
    },
    {
      como: 'parada, de 374 de largura em diante',
      reducedMotion: 'reduce',
      tamanhos: [
        374, 380, 390, 412, 513, 514, 559, 768, 899, 900, 1024, 1059, 1060, 1085, 1086, 1280, 1920,
      ].map((largura) => [largura, 720] as const),
    },
    {
      como: 'rolando, a 640 de altura',
      reducedMotion: 'no-preference',
      tamanhos: [320, 330, 340, 345, 346, 352, 353, 356, 360, 375, 483, 484, 513, 514, 559].map(
        (largura) => [largura, 640] as const,
      ),
    },
    {
      como: 'rolando, a 780 de altura',
      reducedMotion: 'no-preference',
      tamanhos: [
        320, 330, 345, 346, 360, 373, 374, 390, 412, 513, 514, 559, 768, 899, 900, 1024, 1059, 1060,
        1280, 1920,
      ].map((largura) => [largura, 780] as const),
    },
    {
      como: 'rolando, em janela baixa e larga',
      reducedMotion: 'no-preference',
      tamanhos: [
        [1060, 600],
        [1280, 600],
        [1366, 625],
        [1536, 650],
        [1920, 600],
      ] as const,
    },
  ] as const)
    test(`R-15: em ${caminho}, a chegada da fonte não muda as linhas da seção ${como}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto(caminho);
      await expect(secao(page).locator('.bot')).toHaveCount(reducedMotion === 'reduce' ? 0 : 1);
      for (const [width, height] of tamanhos) {
        await page.setViewportSize({ width, height });
        const { final, reserva, arial } = await linhasPorFonte(page);
        const naQuebra = final.filter((texto) => / ou \d+$/.test(texto));
        expect.soft(naQuebra, `perto da quebra, ${width}x${height}`).toEqual([]);
        expect.soft(reserva, `Figtree reserva, ${width}x${height}`).toEqual(final);
        expect.soft(arial, `Arial, ${width}x${height}`).toEqual(final);
      }
    });

/** O que a seção parada mostra: sem bot, com a linha inteira e nada escondido nem fora do lugar. */
const paradas = (page: Page) =>
  secao(page).evaluate((parte) => ({
    bots: parte.querySelectorAll('.bot').length,
    linhas: [...parte.querySelectorAll('.como-linha')].map(
      (linha) => getComputedStyle(linha).strokeDasharray,
    ),
    escondidas: [
      // A dobra da folha é transparente de propósito.
      ...parte.querySelectorAll('li, li :not([opacity])'),
    ].filter((peca) => {
      const { opacity, visibility, display, scale } = getComputedStyle(peca);
      return opacity !== '1' || visibility !== 'visible' || display === 'none' || scale !== 'none';
    }).length,
    cabeNaLargura: document.documentElement.scrollWidth <= innerWidth,
  }));
const PRONTAS = {
  bots: 0,
  linhas: ['none', 'none', 'none', 'none'],
  escondidas: 0,
  cabeNaLargura: true,
};

test('R-14: reduzir o movimento no meio da rolagem mostra as quatro prontas, e desfazer volta', async ({
  page,
}) => {
  await abrirRolando(page);
  await irAte(page, 2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(secao(page)).not.toHaveAttribute('data-rolando');
  expect(await paradas(page)).toEqual(PRONTAS);
  await expect(secao(page).locator('h2')).toBeInViewport();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(secao(page)).toHaveAttribute('data-rolando');
});

test('R-14: no papel, os quatro textos saem inteiros, sem figura nem bot', async ({ page }) => {
  await abrirRolando(page);
  await irAte(page, 1);
  await page.emulateMedia({ media: 'print' });
  const textos = secao(page).locator('li h3, li p');
  await expect(textos.filter({ visible: true })).toHaveCount(8);
  // O texto que acabou de acender ainda termina a transição.
  await expect
    .poll(() =>
      textos.evaluateAll((partes) => partes.map((parte) => getComputedStyle(parte).opacity)),
    )
    .toEqual(Array(8).fill('1'));
  await expect(secao(page).locator('.como-desenho:visible, .bot:visible')).toHaveCount(0);
  expect(await cobertos(page)).toEqual([]);
  // De volta à tela, a linha continua de onde estava.
  await page.emulateMedia({ media: 'screen' });
  await irAte(page, 1);
  expect((await desenho(page)).acesos).toBe(2);
});

for (const { defeito, regra, acusado } of [
  {
    defeito: 'o palco mais largo que a tela',
    regra: '.como-palco { min-width: 2000px !important; }',
    acusado: 'class="como-palco"',
  },
  {
    defeito: 'a etapa que o palco deixa de cortar',
    regra: '.como-palco { overflow: visible !important; }',
    acusado: '<li',
  },
])
  test(`R-15: ${defeito} é acusado em cada largura`, async ({ page }) => {
    await abrirRolando(page);
    await page.evaluate((css) => document.styleSheets[0]?.insertRule(css) ?? 0, regra);
    const larguras = (await sobras(page))
      .filter((sobra) => sobra.includes(acusado))
      .map((sobra) => parseInt(sobra));
    expect([...new Set(larguras)]).toEqual([320, 360, 768, 900, 1024, 1280, 1920]);
  });

test('R-14: numa janela baixa demais, as quatro aparecem prontas', async ({ page }) => {
  await abrirRolando(page);
  await page.setViewportSize({ width: 640, height: 320 });
  await expect(secao(page)).not.toHaveAttribute('data-rolando');
  expect(await paradas(page)).toEqual(PRONTAS);
});

test('R-14: girar o celular no meio da rolagem mostra as quatro prontas, e pô-lo em pé volta a desenhar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await abrirRolando(page);
  await irAte(page, 2);
  await page.setViewportSize({ width: 780, height: 360 });
  await expect(secao(page)).not.toHaveAttribute('data-rolando');
  // As figuras que acabaram de encher ainda terminam a transição.
  await expect.poll(() => paradas(page)).toEqual(PRONTAS);
  await expect(secao(page).locator('h2')).toBeInViewport();
  await page.setViewportSize({ width: 360, height: 780 });
  await expect(secao(page)).toHaveAttribute('data-rolando');
  await expect(secao(page).locator('h2')).toBeInViewport();
  await irAte(page, 2);
  expect(await desenho(page)).toMatchObject({ acesos: 3, cheias: 3 });
  expect(await cobertos(page)).toEqual([]);
});

/**
 * Segura o que o React agenda, como num aparelho lento, sem depender da máquina: ele agenda por
 * MessageChannel. O soltarReact entrega tudo na ordem e espera a página desenhar.
 */
async function segurarReact(page: Page) {
  await page.evaluate(() => {
    const entregar = MessagePort.prototype.postMessage;
    const presas: (() => void)[] = [];
    MessagePort.prototype.postMessage = function (this: MessagePort, mensagem: unknown) {
      presas.push(() => entregar.call(this, mensagem));
    };
    Object.assign(window, {
      soltarReact: () => {
        MessagePort.prototype.postMessage = entregar;
        presas.forEach((soltar) => soltar());
      },
    });
  });
  return () =>
    page.evaluate(() => (window as unknown as { soltarReact: () => void }).soltarReact());
}

/** Muda a janela e espera a página receber os avisos do tamanho novo: o da janela e o da medida. */
async function mudarJanela(page: Page, tamanho: { width: number; height: number }) {
  await page.setViewportSize(tamanho);
  await page.evaluate(async ({ width, height }) => {
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    while (innerWidth !== width || innerHeight !== height) await quadro();
    for (let i = 0; i < 3; i += 1) await quadro();
  }, tamanho);
}

test('R-14: num aparelho lento, a janela que encolhe e logo volta deixa a seção rolando', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await abrirRolando(page);
  const soltarReact = await segurarReact(page);
  await mudarJanela(page, { width: 1280, height: 400 });
  await mudarJanela(page, { width: 1280, height: 720 });
  await soltarReact();
  // Mais três quadros: antes de o React desenhar, a marca antiga ainda estaria lá.
  await mudarJanela(page, { width: 1280, height: 720 });
  await expect(secao(page)).toHaveAttribute('data-rolando');
  await irAte(page, 2);
  expect(await desenho(page)).toMatchObject({ acesos: 3, cheias: 3 });
});

/** Os espaços que uma pessoa pode impor ao texto (WCAG 1.4.12). */
async function espacarTexto(page: Page) {
  await page.evaluate(() =>
    document.styleSheets[0]?.insertRule(
      '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
    ),
  );
  await expect(secao(page).locator('h3').first()).toHaveCSS('word-spacing', /^[1-9]/);
}

test('R-14: com o texto mais espaçado, nada se cobre (WCAG 1.4.12)', async ({ page }) => {
  await abrirRolando(page);
  await espacarTexto(page);
  for (const etapa of [0, 1, 2, 3]) {
    await irAte(page, etapa);
    expect(await cobertos(page), `etapa ${etapa}`).toEqual([]);
  }
});

test('R-14: no computador, a linha de baixo mais espaçada cresce sem chegar ao pé da tela', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await abrirRolando(page);
  await espacarTexto(page);
  await irAte(page, 1);
  await expect(secao(page)).toHaveAttribute('data-rolando');
  expect(await vaoDaLinha(page)).toBeGreaterThanOrEqual(8);
});

/** O rodapé, fora da tela, diz que o arquivo do movimento chegou. */
const esperarMovimento = (page: Page) =>
  expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');

/** O alto de uma seção em relação ao da tela, depois de o movimento chegar. */
const ondeEsta = async (page: Page, id: string) => {
  await esperarMovimento(page);
  return page.locator(id).evaluate((parte) => parte.getBoundingClientRect().top);
};
const irEVoltar = async (page: Page) => {
  await page.goto('/en/');
  await page.goBack();
};

test('R-15: voltar pelo histórico no meio da seção deixa a pessoa onde estava', async ({
  page,
}) => {
  await abrirRolando(page);
  for (const etapas of [1, 2]) {
    await irAte(page, etapas);
    const antes = await ondeEsta(page, '#como');
    await irEVoltar(page);
    await expect
      .poll(async () => Math.abs((await ondeEsta(page, '#como')) - antes), `etapa ${etapas}`)
      .toBeLessThan(2);
  }
});

test('R-15: voltar pelo histórico na seção de baixo deixa a pessoa onde estava', async ({
  page,
}) => {
  await abrirRolando(page);
  await page.locator('#medida').evaluate((parte) => {
    scrollTo({ top: parte.getBoundingClientRect().top + scrollY, behavior: 'instant' });
  });
  await irEVoltar(page);
  await expect.poll(async () => Math.abs(await ondeEsta(page, '#medida'))).toBeLessThan(2);
});

/** Abre a página com os scripts presos no servidor, como numa rede ruim. Devolve quem os solta. */
async function abrirSemOScript(page: Page, caminho = '/') {
  let soltar = () => {};
  const presos = new Promise<void>((pronto) => (soltar = pronto));
  await page.route('**/*.js', async (rota) => {
    await presos;
    await rota.continue();
  });
  await semAbertura(page);
  await page.goto(caminho, { waitUntil: 'commit' });
  // Sem esperar as fontes: no WebKit, o document.fonts.ready só vem depois de a página carregar.
  await page.getByRole('contentinfo').waitFor();
  return soltar;
}
const alturaDaSecao = (page: Page) =>
  secao(page).evaluate((parte) => parte.getBoundingClientRect().height);

for (const [width, height] of [
  [360, 640],
  [360, 780],
  [768, 1024],
  [1000, 600],
  [1280, 600],
  [1280, 780],
  [1920, 1080],
] as const) {
  test(`R-15: a ${width}x${height}, ligar a seção não muda a altura dela`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const soltar = await abrirSemOScript(page);
    const antes = await alturaDaSecao(page);
    await expect(secao(page)).not.toHaveAttribute('data-rolando');
    soltar();
    await expect(secao(page)).toHaveAttribute('data-rolando');
    expect(Math.abs((await alturaDaSecao(page)) - antes)).toBeLessThan(1);
  });

  test(`R-09: a ${width}x${height}, sem o script, há etapa à vista em cada ponto da seção`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const soltar = await abrirSemOScript(page);
    expect(await paradas(page)).toEqual(PRONTAS);
    const semEtapa = await secao(page).evaluate(async (parte) => {
      const { top, height } = parte.getBoundingClientRect();
      const comeco = top + scrollY;
      const vazios: number[] = [];
      for (let andado = 0; andado <= height - innerHeight; andado += 60) {
        scrollTo({ top: comeco + andado, behavior: 'instant' });
        await new Promise(requestAnimationFrame);
        const aVista = [...parte.querySelectorAll('li')].map((etapa) => {
          const caixa = etapa.getBoundingClientRect();
          return Math.min(caixa.bottom, innerHeight) - Math.max(caixa.top, 0);
        });
        if (Math.max(...aVista) < 150) vazios.push(andado);
      }
      return vazios;
    });
    expect(semEtapa).toEqual([]);
    soltar();
  });
}

test('R-15: numa janela de computador baixa demais, a seção já sai do build com a altura de parada', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1059, height: 540 });
  const soltar = await abrirSemOScript(page, '/en/');
  const antes = await alturaDaSecao(page);
  soltar();
  await expect(secao(page)).toHaveAttribute('data-decidida');
  await expect(secao(page)).not.toHaveAttribute('data-rolando');
  expect(await paradas(page)).toEqual(PRONTAS);
  expect(Math.abs((await alturaDaSecao(page)) - antes)).toBeLessThan(1);
});

test.describe('o movimento que chega depois da abertura', () => {
  // Aqui, quem interage é cada teste.
  test.use({ interage: false });
  const ARQUIVO = /\/movimentos-[^/]+\.js$/;
  const irParaASecao = (page: Page) =>
    secao(page).evaluate((parte) => {
      scrollTo({ top: parte.getBoundingClientRect().top + scrollY + 300, behavior: 'instant' });
    });
  /** Perto do fim da altura reservada: sem ela, este lugar já é de outra seção. */
  const irAoFimDaSecao = (page: Page) =>
    secao(page).evaluate((parte) => {
      const { bottom } = parte.getBoundingClientRect();
      scrollTo({ top: bottom + scrollY - innerHeight - 200, behavior: 'instant' });
    });
  /** A pessoa não perdeu a seção: ela ainda cobre o meio da tela. */
  const cobreOMeio = (page: Page) =>
    secao(page).evaluate((parte) => {
      const { top, bottom } = parte.getBoundingClientRect();
      return top <= innerHeight / 2 && bottom >= innerHeight / 2;
    });
  const topoDaSecao = (page: Page) =>
    secao(page).evaluate((parte) => parte.getBoundingClientRect().top);

  /** Prende o arquivo no servidor. Devolve quem o solta. */
  async function prenderOArquivo(page: Page) {
    let soltar = () => {};
    const solto = new Promise<void>((pronto) => (soltar = pronto));
    await page.route(ARQUIVO, async (rota) => {
      await solto;
      await rota.continue();
    });
    return soltar;
  }

  test('R-14: se o arquivo não chega, as etapas ficam prontas, e o botão responde', async ({
    page,
    guarda,
  }) => {
    await page.route(ARQUIVO, (rota) => rota.abort());
    await page.goto('/');
    const falhou = page.waitForEvent('requestfailed');
    await irParaASecao(page);
    await falhou;
    await expect(secao(page)).not.toHaveAttribute('data-rolando');
    expect(await paradas(page)).toEqual(PRONTAS);
    await segurarAviso(page);
    await secao(page).getByRole('button', { name: pt.comecar }).click();
    await expect(page.getByRole('status').getByText(pt.aviso, { exact: true })).toBeVisible();
    // O navegador escreve no console o arquivo que faltou, e só isso.
    expect(
      (await guarda.recolher()).filter((aviso) => !/^console: .*(load|fetch)/i.test(aviso)),
    ).toEqual([]);
  });

  test('R-15: o arquivo que chega com a seção à vista não muda o que a pessoa vê', async ({
    page,
  }) => {
    const soltar = await prenderOArquivo(page);
    await page.goto('/');
    await irParaASecao(page);
    const antes = await topoDaSecao(page);
    soltar();
    await esperarMovimento(page);
    await page.waitForTimeout(300);
    await expect(secao(page)).not.toHaveAttribute('data-rolando');
    expect(await paradas(page)).toEqual(PRONTAS);
    expect(await topoDaSecao(page)).toBe(antes);
  });

  test('R-15: ligar a seção não corta a rolagem de quem aperta End', async ({ page }) => {
    const soltar = await prenderOArquivo(page);
    await page.goto('/');
    await irParaASecao(page);
    soltar();
    await esperarMovimento(page);
    await expect(secao(page)).not.toHaveAttribute('data-rolando');
    // No caminho, a seção sai da tela e liga.
    await page.keyboard.press('End');
    await expect(secao(page)).toHaveAttribute('data-rolando');
    await expect
      .poll(() => page.evaluate(() => document.body.scrollHeight - innerHeight - scrollY))
      .toBeLessThan(2);
  });

  test('R-15: girar o celular com as etapas ainda paradas não tira a pessoa da seção', async ({
    page,
  }) => {
    await prenderOArquivo(page);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/');
    await irAoFimDaSecao(page);
    await expect(secao(page)).toBeInViewport();
    await page.setViewportSize({ width: 780, height: 360 });
    await expect(secao(page)).toHaveCSS('display', 'block');
    await page.waitForTimeout(300);
    expect(await cobreOMeio(page)).toBe(true);
  });

  test('R-14, R-15: reduzir o movimento com as etapas ainda paradas não tira a pessoa da seção', async ({
    page,
  }) => {
    await page.goto('/');
    await irAoFimDaSecao(page);
    await esperarMovimento(page);
    await expect(secao(page)).not.toHaveAttribute('data-rolando');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(secao(page)).toHaveCSS('display', 'block');
    await page.waitForTimeout(300);
    expect(await cobreOMeio(page)).toBe(true);
    expect(await paradas(page)).toEqual(PRONTAS);
  });
});

test('R-15: um link para a seção de baixo chega nela, mesmo com esta crescendo antes', async ({
  page,
}) => {
  await abrirRolando(page, '/#medida');
  // A posição da rolagem é inteira, e a da seção, não.
  await expect
    .poll(() =>
      page.locator('#medida').evaluate((parte) => Math.abs(parte.getBoundingClientRect().top)),
    )
    .toBeLessThan(1.5);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-09, R-14: as quatro etapas já saem prontas do build', async ({ page }) => {
    await page.goto('/');
    await expect(secao(page).locator('h3:visible')).toHaveText(
      pt.como.etapas.map(({ nome }) => nome),
    );
    expect(await paradas(page)).toEqual(PRONTAS);
    // Nada vai ligar a seção: ela tem a altura do que mostra.
    const sobra = await secao(page).evaluate((parte) => {
      const pe = parte.querySelector('.como-palco')?.getBoundingClientRect().bottom ?? 0;
      return parte.getBoundingClientRect().bottom - pe;
    });
    expect(sobra).toBeLessThan(110);
  });
});
