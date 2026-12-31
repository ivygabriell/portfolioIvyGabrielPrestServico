// Dúvidas (R-12): abrir e fechar, as fileiras e o texto inteiro à vista, nas duas línguas.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { TELAS_DA_BUSCA, acharNaPagina, enderecoDoTexto } from './apoio/busca';
import { esperarMarca } from './apoio/marca';
import { tab } from './apoio/menu';
import { ABRE_NA_CHEGADA } from './apoio/motores';
import { CORTADO, PARADO, alturaAoFechar, tocarEMedir } from './apoio/no-lugar';
import { esperarReact } from './apoio/react';
import { pararRelogio, rolarAte } from './apoio/relogio';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

const LARGURAS = [320, 360, 768, 900, 1024, 1280, 1920];
/** O espaçamento que a WCAG 1.4.12 manda aceitar. */
const ESPACADO =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }';

const perguntas = (page: Page) => page.locator('#duvidas h3 button');
const respostas = (page: Page) => page.locator('#duvidas .duvida p').filter({ visible: true });

/**
 * Espera o navegador avisar onde o bot está: só depois ele acompanha a pergunta aberta. Um WebKit que
 * acabou de abrir demora a avisar, e o waitForFunction pede quadros de verdade (#135).
 */
const esperarBot = (page: Page) =>
  page.waitForFunction(() =>
    document.querySelector('#duvidas .bot')?.getAttribute('style')?.includes('--altura'),
  );

/**
 * Abre as dez, uma por uma, em cada largura, e diz o que ficou cortado ou coberto. Na lista, elas ficam
 * abertas, e depois fecham uma por uma: o bot passa por cada uma, aberta e fechada. Sem movimento, a
 * tela já está no fim quando o clique volta.
 */
const defeitos = (page: Page) =>
  page.locator('#duvidas').evaluate(async (secao) => {
    const caixa = (parte: Element | null | undefined) => {
      const texto = document.createRange();
      if (!parte) throw new Error('falta uma parte do bloco');
      texto.selectNodeContents(parte);
      return parte.matches('p, h3 span')
        ? texto.getBoundingClientRect()
        : parte.getBoundingClientRect();
    };
    const cobre = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 0.5 &&
      b.left < a.right - 0.5 &&
      a.top < b.bottom - 0.5 &&
      b.top < a.bottom - 0.5;
    const achados: string[] = [];
    const bot = secao.querySelector('.bot');
    const botoes = [...secao.querySelectorAll<HTMLButtonElement>('h3 button')];
    // O React só mostra a mudança depois do clique, e o bot segue o tamanho dos blocos no quadro seguinte.
    const tocar = async (botao: HTMLButtonElement) => {
      botao.click();
      await new Promise((pronto) => setTimeout(pronto));
    };
    const naLista = innerWidth < 900;
    if (naLista)
      for (const botao of secao.querySelectorAll<HTMLButtonElement>('[aria-expanded="true"]'))
        await tocar(botao);
    for (const botao of naLista ? [...botoes, ...botoes] : botoes) {
      await tocar(botao);
      // Cada bloco, aberto ou fechado, depois deste toque.
      for (const bloco of secao.querySelectorAll('.duvida')) {
        const aberto = bloco.querySelector('[aria-expanded="true"]') !== null;
        const [fora, pergunta] = [caixa(bloco), caixa(bloco.querySelector('h3 span'))];
        const partes = { pergunta, ...(aberto && { resposta: caixa(bloco.querySelector('p')) }) };
        const icone = caixa(bloco.querySelector('svg'));
        const onde = `${innerWidth} px, tocada "${botao.textContent}", bloco "${bloco.querySelector('h3')?.textContent}"`;
        for (const [nome, { left, right, top, bottom }] of Object.entries(partes))
          if (left < fora.left || right > fora.right || top < fora.top || bottom > fora.bottom)
            achados.push(`${onde}: ${nome} cortada`);
        // O anel de foco segue o botão: se ele passa do bloco, o anel sai cortado.
        if (caixa(bloco.querySelector('button')).right > fora.right + 0.5)
          achados.push(`${onde}: botão mais largo que o bloco`);
        if (cobre(pergunta, caixa(bot))) achados.push(`${onde}: pergunta sob o bot`);
        if (cobre(pergunta, icone)) achados.push(`${onde}: pergunta sobre o desenho`);
        if (partes.resposta && cobre(partes.resposta, pergunta))
          achados.push(`${onde}: resposta sobre a pergunta`);
        if (partes.resposta && cobre(partes.resposta, icone))
          achados.push(`${onde}: resposta sobre o desenho`);
        if (partes.resposta && cobre(partes.resposta, caixa(bot)))
          achados.push(`${onde}: resposta sob o bot`);
      }
    }
    return achados;
  });

for (const [caminho, { duvidas }] of [['/', pt] as const, ['/en/', en] as const]) {
  const [primeira, segunda] = duvidas.itens;

  test.describe(`Dúvidas, em ${caminho}`, () => {
    test('R-12: no computador, o clique abre uma pergunta e fecha a anterior', async ({ page }) => {
      await page.setViewportSize({ width: 900, height: 800 });
      await page.goto(caminho);
      await expect(respostas(page)).toHaveText([primeira.resposta]);
      await page.getByRole('button', { name: segunda.pergunta, expanded: false }).click();
      await expect(
        page.getByRole('button', { name: segunda.pergunta, expanded: true }),
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: primeira.pergunta, expanded: false }),
      ).toBeVisible();
      await expect(respostas(page)).toHaveText([segunda.resposta]);
    });

    test('R-12: até 899 px, o toque abre uma pergunta sem fechar a outra, e outro toque a fecha', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 899, height: 800 });
      await page.goto(caminho);
      await page.getByRole('button', { name: segunda.pergunta, expanded: false }).click();
      await expect(respostas(page)).toHaveText([primeira.resposta, segunda.resposta]);
      await page.getByRole('button', { name: segunda.pergunta, expanded: true }).click();
      await expect(
        page.getByRole('button', { name: segunda.pergunta, expanded: false }),
      ).toBeVisible();
      await expect(respostas(page)).toHaveText([primeira.resposta]);
    });

    test('R-12: o teclado chega à pergunta seguinte e a abre, sem perder o foco', async ({
      page,
      browserName,
    }) => {
      await page.goto(caminho);
      await perguntas(page).first().focus();
      await page.keyboard.press(tab(browserName));
      const seguinte = page.getByRole('button', { name: segunda.pergunta });
      await expect(seguinte).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(seguinte).toHaveAttribute('aria-expanded', 'true');
      await expect(seguinte).toBeFocused();
      await expect(page.getByText(segunda.resposta)).toBeVisible();
    });

    test('R-12, R-15: nenhum texto é cortado nem coberto, de 320 a 1920 px', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarReact(page);
      await esperarBot(page);
      const achados: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 720 });
        achados.push(...(await defeitos(page)));
      }
      expect(achados).toEqual([]);
    });

    test('R-14: com o texto mais espaçado, nada é cortado nem coberto', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarReact(page);
      await esperarBot(page);
      await page.evaluate((regra) => document.styleSheets[0]?.insertRule(regra), ESPACADO);
      const achados: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 720 });
        achados.push(...(await defeitos(page)));
      }
      expect(achados).toEqual([]);
    });
  });
}

test('R-12: no computador, as fileiras têm quatro, três e três blocos', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const alturas = await page
    .locator('.duvida')
    .evaluateAll((blocos) => blocos.map((bloco) => (bloco as HTMLElement).offsetTop));
  const fileiras = [...new Set(alturas)].map(
    (altura) => alturas.filter((outra) => outra === altura).length,
  );
  expect(fileiras).toEqual([4, 3, 3]);
});

test('R-15: quando a janela muda de tamanho, os blocos já cabem nela no quadro seguinte', async ({
  page,
}) => {
  await page.goto('/');
  await esperarReact(page);
  /** Quanto sobra, ou falta, entre o último bloco de cada fileira e a borda do quadro. */
  const sobraDasFileiras = () =>
    page.locator('.duvidas-quadro').evaluate(async (quadro) => {
      for (let i = 0; i < 2; i += 1) await new Promise(requestAnimationFrame);
      const { right } = quadro.getBoundingClientRect();
      return [...quadro.querySelectorAll('ul')].map((fileira) =>
        Math.abs(
          Math.round(right - (fileira.lastElementChild?.getBoundingClientRect().right ?? 0)),
        ),
      );
    });
  for (const width of [1920, 900, 360, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    expect(await sobraDasFileiras()).toEqual([0, 0, 0]);
  }
});

/** As alturas das dez perguntas com uma fonte, e se o navegador já a carregou. */
const comAFonte = (page: Page, fonte: string) =>
  page.locator('#duvidas').evaluate((secao, fonte) => {
    secao.style.fontFamily = `"${fonte}"`;
    const alturas = [...secao.querySelectorAll('h3 span')].map(
      (texto) => texto.getBoundingClientRect().height,
    );
    secao.style.fontFamily = '';
    return { alturas, pronta: document.fonts.check(`800 20px "${fonte}"`) };
  }, fonte);

/**
 * Carrega a Figtree e a reserva, com o peso das perguntas. A espera é no Node: dentro da página, ela
 * trava o Firefox sem JavaScript.
 */
async function esperarFontes(page: Page) {
  for (const fonte of ['Figtree', 'Figtree reserva'])
    await expect.poll(async () => (await comAFonte(page, fonte)).pronta).toBe(true);
}

/**
 * As perguntas que ocupam outro número de linhas enquanto a Figtree não chega. O Firefox usa a Arial
 * nessa espera, e os outros usam a reserva: as duas são medidas aqui, em qualquer navegador.
 */
async function quebramDeOutroJeito(page: Page, perguntas: string[]) {
  const certas = (await comAFonte(page, 'Figtree')).alturas;
  const achadas: string[] = [];
  for (const fonte of ['Figtree reserva', 'Arial']) {
    const { alturas } = await comAFonte(page, fonte);
    perguntas.forEach((pergunta, i) => {
      if (Math.abs((alturas[i] ?? NaN) - (certas[i] ?? NaN)) < 3) return;
      achadas.push(`${page.viewportSize()?.width} px, ${fonte}: ${pergunta}`);
    });
  }
  return achadas;
}

for (const javaScriptEnabled of [true, false]) {
  test.describe(`na lista, ${javaScriptEnabled ? 'com' : 'sem'} JavaScript`, () => {
    test.use({ javaScriptEnabled });
    for (const [caminho, { duvidas }] of [['/', pt] as const, ['/en/', en] as const])
      test(`R-15: as perguntas não mudam de linhas quando a fonte chega, em ${caminho}`, async ({
        page,
      }) => {
        await page.goto(caminho);
        await esperarFontes(page);
        const textos = duvidas.itens.map(({ pergunta }) => pergunta);
        const achadas: string[] = [];
        for (const width of [
          320, 330, 339, 340, 345, 360, 375, 390, 412, 430, 480, 559, 560, 600, 767, 768, 820, 899,
        ]) {
          await page.setViewportSize({ width, height: 800 });
          achadas.push(...(await quebramDeOutroJeito(page, textos)));
        }
        expect(achadas).toEqual([]);
      });
  });
}

test('R-21: o bot pula para o canto da pergunta aberta, e a resposta volta a ser um texto só', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/');
  await esperarReact(page);
  // O logo do rodapé só espera depois que o arquivo do movimento chega.
  await esperarMarca(page, '.rodape .logo', 'data-espera', '');
  await pararRelogio(page);
  const ultima = page.locator('.duvida').last();
  await rolarAte(ultima);
  // As palavras são lidas na mesma tarefa do clique: elas duram menos que uma ida e volta.
  const palavras = await ultima.locator('h3 button').evaluate(async (botao: HTMLElement) => {
    botao.click();
    await Promise.resolve();
    return document.querySelectorAll('.duvida-palavra').length;
  });
  expect(palavras).toBeGreaterThan(0);
  // No meio do pulo, de 560 ms, o bot não pisa em nenhum dos dois blocos.
  await page.clock.runFor(280);
  const pisados = await page.locator('#duvidas').evaluate((secao) => {
    const blocos = [...secao.querySelectorAll('.duvida')];
    const bot = secao.querySelector('.bot')?.getBoundingClientRect();
    if (!bot) throw new Error('não há bot em Dúvidas');
    const x = (bot.left + bot.right) / 2;
    return [blocos.at(0), blocos.at(-1)].filter((bloco) => {
      const chao = bloco?.getBoundingClientRect() ?? new DOMRect();
      return x > chao.left && x < chao.right && bot.bottom > chao.top && bot.bottom < chao.bottom;
    }).length;
  });
  expect(pisados).toBe(0);
  await page.clock.runFor(1000);
  await expect(page.locator('.duvida-palavra')).toHaveCount(0);
  await expect
    .poll(async () => {
      const [bloco, bot] = [
        await ultima.boundingBox(),
        await page.locator('#duvidas .bot').boundingBox(),
      ];
      if (!bloco || !bot) return 'sem caixa';
      const dentro = bot.x > bloco.x && bot.y > bloco.y;
      return (
        dentro &&
        bot.x + bot.width < bloco.x + bloco.width &&
        bot.y + bot.height < bloco.y + bloco.height
      );
    })
    .toBe(true);
});

test('R-14, R-15: sem movimento, o bot acompanha o bloco que cresce depois', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const doCanto = () =>
    page.locator('#duvidas').evaluate((secao) => {
      const [bloco, bot] = [
        secao.querySelector('.duvida[data-aberta]'),
        secao.querySelector('.bot'),
      ];
      if (!bloco || !bot) throw new Error('falta o bloco ou o bot');
      const [fora, dentro] = [bloco.getBoundingClientRect(), bot.getBoundingClientRect()];
      return { x: fora.right - dentro.right, y: fora.bottom - dentro.bottom };
    });
  await expect(page.locator('#duvidas .bot')).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    // O aviso do tamanho sai depois do desenho: dois quadros bastam para o bot já estar no canto.
    for (let quadro = 0; quadro < 2; quadro += 1) await new Promise(requestAnimationFrame);
  });
  const antes = await doCanto();
  // Como a fonte que chega tarde: o texto muda de altura, e a janela não.
  await page.evaluate(() =>
    document.styleSheets[0]?.insertRule('.duvida-resposta p { min-height: 500px !important; }'),
  );
  await expect
    .poll(async () => {
      const { x, y } = await doCanto();
      return Math.max(Math.abs(x - antes.x), Math.abs(y - antes.y));
    })
    .toBeLessThan(1);
});

/** Passa por cada fileira, como quem chega rolando, e espera os blocos dela entrarem. */
async function chegarNaSecao(page: Page) {
  for (const fileira of await page.locator('.duvidas-quadro ul').all()) {
    await fileira.evaluate((lista) =>
      lista.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await expect(fileira.locator('[data-espera]')).toHaveCount(0);
  }
}

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 899, height: 1100 },
])
  test.describe(`na lista, a ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const { onde, demora, reducedMotion } of [
      { onde: 'num aparelho rápido', demora: 0, reducedMotion: 'no-preference' },
      { onde: 'num aparelho lento', demora: 700, reducedMotion: 'no-preference' },
      { onde: 'com movimento reduzido', demora: 0, reducedMotion: 'reduce' },
    ] as const)
      test(`R-12: ${onde}, abrir uma pergunta não move a página, nem o título, nem o que está acima`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion });
        await page.goto('/');
        await esperarReact(page);
        await esperarBot(page);
        await chegarNaSecao(page);
        expect(await tocarEMedir(perguntas(page).nth(3), demora)).toEqual(PARADO);
        await expect(perguntas(page).nth(3)).toHaveAttribute('aria-expanded', 'true');
        await expect(perguntas(page).nth(0)).toHaveAttribute('aria-expanded', 'true');
      });

    test('R-12: a pergunta cortada pelo alto da tela abre sem mover a página', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/');
      await esperarReact(page);
      await esperarBot(page);
      await chegarNaSecao(page);
      expect(await tocarEMedir(perguntas(page).nth(3), 0, CORTADO)).toEqual(PARADO);
      await expect(perguntas(page).nth(3)).toHaveAttribute('aria-expanded', 'true');
    });

    test('R-12: a pergunta cortada pelo alto da tela abre sem mover a página, com movimento reduzido', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await esperarReact(page);
      await esperarBot(page);
      await chegarNaSecao(page);
      expect(await tocarEMedir(perguntas(page).nth(3), 0, CORTADO)).toEqual(PARADO);
      await expect(perguntas(page).nth(3)).toHaveAttribute('aria-expanded', 'true');
    });

    test('R-12: tocar na pergunta aberta a fecha, sem mover a página, nem o título, nem o que está acima', async ({
      page,
    }) => {
      await page.goto('/');
      await esperarReact(page);
      await esperarBot(page);
      await chegarNaSecao(page);
      await tocarEMedir(perguntas(page).nth(3));
      expect(await tocarEMedir(perguntas(page).nth(3))).toEqual(PARADO);
      await expect(perguntas(page).nth(3)).toHaveAttribute('aria-expanded', 'false');
      await expect(respostas(page)).toHaveCount(1);
    });
  });

test('R-12: no celular, abrir uma pergunta não puxa de volta a página que vai a outro lugar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await esperarReact(page);
  await perguntas(page).nth(8).click();
  await expect(page.locator('.duvida-palavra')).toHaveCount(0);
  const y = await perguntas(page)
    .nth(9)
    .evaluate(async (botao: HTMLElement) => {
      botao.click();
      await new Promise(requestAnimationFrame);
      scrollTo({ top: 0, behavior: 'instant' });
      await new Promise((pronto) => setTimeout(pronto, 900));
      return scrollY;
    });
  expect(y).toBe(0);
});

test('R-12: na lista, o que fecha encolhe aos poucos, com o texto ainda na conta da altura', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await esperarReact(page);
  await chegarNaSecao(page);
  // O primeiro toque liga as transições de Serviços.
  await tocarEMedir(perguntas(page).nth(3));
  expect(await alturaAoFechar(perguntas(page).nth(3))).toBeGreaterThan(0.95);
});

test('R-12: na chegada, nenhuma resposta espera para se esconder da página', async ({ page }) => {
  await page.addInitScript(() => {
    const esperas: string[] = [];
    Object.assign(window, { esperas });
    addEventListener('transitionrun', ({ propertyName }) => esperas.push(propertyName));
  });
  await page.goto('/');
  await esperarReact(page);
  const fechada = page.locator('.duvida-resposta > div').nth(7);
  await expect(fechada).toHaveAttribute('hidden', 'until-found');
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const esperas = await page.evaluate(() => (window as unknown as { esperas: string[] }).esperas);
  expect(esperas.filter((propriedade) => propriedade === 'content-visibility')).toEqual([]);
});

for (const tela of TELAS_DA_BUSCA)
  for (const { quando, antes, tag } of [
    { quando: 'na chegada', antes: 'about:blank', tag: ABRE_NA_CHEGADA },
    { quando: 'com a página aberta', antes: '/', tag: [] },
  ])
    test(
      `R-12: a ${tela.width} x ${tela.height}, ${quando}, o texto procurado abre a resposta e fica à vista`,
      { tag },
      async ({ page }) => {
        await page.setViewportSize(tela);
        await page.goto(antes);
        if (antes === '/') await esperarReact(page);
        const { pergunta, resposta } = pt.duvidas.itens[7];
        await page.goto(enderecoDoTexto(resposta));
        await expect(page.getByRole('button', { name: pergunta, expanded: true })).toBeVisible();
        // O lugar que vale é o do fim: a altura que ainda cresce leva o texto embora. Inteiro, ele dá 0,998
        // no WebKit, que arredonda.
        await page.waitForFunction(() =>
          [...document.querySelectorAll('.duvida, .duvida-resposta')].every(
            (parte) => parte.getAnimations().length === 0,
          ),
        );
        await expect(page.getByText(resposta)).toBeInViewport({ ratio: 0.99 });
        await expect(respostas(page)).toHaveCount(tela.width < 900 ? 2 : 1);
      },
    );

test('R-12: a busca do navegador acha a resposta fechada, sem ninguém tocar na página', async ({
  page,
}) => {
  await page.goto('/');
  await esperarReact(page);
  await expect.poll(() => acharNaPagina(page, pt.duvidas.itens[7].resposta)).toBe(true);
});

test('R-12: no papel, as dez respostas aparecem inteiras', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ media: 'print' });
  await expect(respostas(page)).toHaveText(pt.duvidas.itens.map(({ resposta }) => resposta));
  await expect
    .poll(() =>
      page
        .locator('.duvida-resposta > div')
        .evaluateAll((caixas) => caixas.filter((c) => c.scrollHeight > c.clientHeight + 1).length),
    )
    .toBe(0);
  // Cada resposta ocupa a largura do bloco, também a que estava aberta ao lado da pergunta.
  const foraDoLugar = await page.locator('.duvida').evaluateAll(
    (blocos) =>
      blocos.filter((bloco) => {
        const [fora, dentro] = [bloco, bloco.querySelector('p')].map((parte) =>
          parte?.getBoundingClientRect(),
        );
        return Math.abs((fora?.left ?? 0) - (dentro?.left ?? Infinity)) > 1;
      }).length,
  );
  expect(foraDoLugar).toBe(0);
});

// Uma medida da página inteira por teste: cada seção nova a deixa mais demorada.
for (const tema of ['claro', 'escuro'] as const)
  for (const i of [5, 6])
    test(`R-14: no tema ${tema}, o axe não acusa nada com a resposta ${i + 1} aberta`, async ({
      page,
    }) => {
      await page.goto('/');
      await esperarReact(page);
      await escolherTema(page, tema);
      await perguntas(page).nth(i).click();
      await expect(perguntas(page).nth(i)).toHaveAttribute('aria-expanded', 'true');
      expect(await violacoesDoAxe(page)).toEqual([]);
    });
