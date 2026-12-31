// As onze frases de Serviços no navegador, nas duas línguas (R-08, com R-05, R-06, R-14 e R-21).
import type { Locator, Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { TELAS_DA_BUSCA, acharNaPagina, enderecoDoTexto } from './apoio/busca';
import { FOLGA } from './apoio/folga';
import { ABRE_NA_CHEGADA } from './apoio/motores';
import { CORTADO, PARADO, alturaAoFechar, tocarEMedir } from './apoio/no-lugar';
import { esperarReact } from './apoio/react';
import { esperarRolagem } from './apoio/relogio';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

const frases = (page: Page) => page.locator('#servicos h3 button');

/** A frase anda 20 px para o lado, para dentro do cartão ou para fora: é do desenho aprovado. */
const NO_LUGAR = { ...PARADO, lado: 20 };

/** Espera o React e o arquivo do movimento, que traz o botão de pausa. */
async function esperarMovimento(page: Page) {
  await esperarReact(page);
  await expect(page.locator('.servicos-pausa')).toHaveAttribute('data-liga');
}

/**
 * Abre a frase e guarda, a cada quadro até a troca acabar, a distância dela ao alto da tela e a
 * altura da seção. O aparelho lento demora a pintar o primeiro quadro depois do clique. A troca
 * acaba quando a lista fica dez quadros sem se animar: a transição começa um pouco depois do clique.
 */
const alturasNaTroca = (page: Page, qual: number, demora: number) =>
  frases(page)
    .nth(qual)
    .evaluate(async (botao: HTMLButtonElement, demora) => {
      const alturas: number[] = [];
      const daSecao = new Set<number>();
      const secao = botao.closest('section') ?? botao;
      botao.click();
      // O React responde ao clique aqui.
      await Promise.resolve();
      const livre = performance.now() + demora;
      while (performance.now() < livre);
      const lista = botao.closest('.servicos-lista');
      for (let parados = 0; parados < 10; parados++) {
        await new Promise((pronto) => requestAnimationFrame(pronto));
        if (lista?.getAnimations().length) parados = 0;
        alturas.push(Math.round(botao.getBoundingClientRect().top));
        daSecao.add(Math.round(secao.getBoundingClientRect().height));
      }
      return { alturas, daSecao: [...daSecao] };
    }, demora);

/** Passa pelo título, como quem chega rolando, e espera ele e os blocos entrarem. */
const chegarNaSecao = async (page: Page) => {
  await page
    .locator('#servicos h2')
    .evaluate((titulo) => titulo.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(page.locator('#servicos [data-espera]')).toHaveCount(0);
};

/** Leva a frase a essa distância do alto da tela, com a seção já inteira. */
const levar = async (page: Page, qual: number, distancia: number) => {
  await chegarNaSecao(page);
  await frases(page)
    .nth(qual)
    .evaluate(
      (botao, ate) =>
        scrollBy({ top: botao.getBoundingClientRect().top - ate, behavior: 'instant' }),
      distancia,
    );
  // Enquanto entra, o bloco ainda está abaixo do lugar dele.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.servicos-item')].every(
      (item) => item.getAnimations().length === 0,
    ),
  );
};
/** Como num navegador que não segura a rolagem sozinho: https://caniuse.com/css-overflow-anchor */
const semAncora = (page: Page) =>
  page.evaluate(() =>
    document.styleSheets[0]?.insertRule('* { overflow-anchor: none !important; }'),
  );

/**
 * Abre as onze, uma por uma, e diz o que ficou fora do lugar: a altura que mudou, o texto cortado, o
 * que o bot cobre e a frase fora da tela. Na lista, elas ficam abertas, e depois fecham de baixo para
 * cima: o bot passa por cada uma, aberta e fechada, com a de cima aberta. Sem movimento, a tela já está
 * no fim quando o clique volta.
 */
const defeitos = (page: Page) =>
  page.locator('#servicos').evaluate(async (secao) => {
    const achados: string[] = [];
    const alturas = new Set<number>();
    const bot = secao.querySelector('.bot svg');
    if (!bot) throw new Error('não há bot em Serviços');
    const botoes = [...secao.querySelectorAll<HTMLButtonElement>('h3 button')];
    const estaAberta = (botao: Element) => botao.getAttribute('aria-expanded') === 'true';
    // O React só mostra a mudança depois do clique.
    const tocar = async (botao: HTMLButtonElement) => {
      botao.click();
      await new Promise((pronto) => setTimeout(pronto));
    };
    const naLista = innerWidth < 900;
    if (naLista) for (const botao of botoes.filter(estaAberta)) await tocar(botao);
    for (const botao of naLista ? [...botoes, ...botoes.toReversed()] : botoes) {
      botao.scrollIntoView({ block: 'nearest' });
      await tocar(botao);
      const onde = `${innerWidth} px, ${estaAberta(botao) ? 'aberta' : 'fechada'} ${botao.textContent}`;
      if (!naLista) alturas.add(Math.round(secao.getBoundingClientRect().height));
      const { top: alto, bottom: baixo } = botao.getBoundingClientRect();
      if (alto < -1 || baixo > innerHeight + 1)
        achados.push(`${onde}: a frase saiu da tela, de ${alto} a ${baixo} em ${innerHeight}`);
      const painel = botao.closest('li')?.querySelector('.servicos-painel');
      if (!painel) throw new Error('a frase não tem painel');
      // O cartão mais alto tem 502,45 px: o Firefox arredonda o conteúdo para 503, e a caixa, para 502.
      if (
        estaAberta(botao) &&
        (painel.scrollHeight > painel.clientHeight + 1 || painel.scrollWidth > painel.clientWidth)
      )
        achados.push(
          `${onde}: o serviço não cabe, ${painel.scrollWidth} em ${painel.clientWidth}, ${painel.scrollHeight} em ${painel.clientHeight} (${painel.getBoundingClientRect().height})`,
        );
      const doBot = bot.getBoundingClientRect();
      const pes = botao.closest('h3')?.getBoundingClientRect().top ?? 0;
      if (Math.abs(doBot.bottom - pes) > 4) achados.push(`${onde}: o bot não pisa na frase`);
      for (const parte of secao.querySelectorAll('h2, p, h3 button, .servicos-acoes button')) {
        if (!parte.checkVisibility({ visibilityProperty: true })) continue;
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        const caixa = parte.getBoundingClientRect();
        const letras = texto.getBoundingClientRect();
        if (letras.right > caixa.right + 1 || letras.right > innerWidth || letras.left < 0)
          achados.push(`${onde}: cortado ${parte.textContent}`);
        // Quantos pixels do bot caem sobre ela. Os pés encostam na borda do botão, por desenho: o
        // décimo de pixel é o arredondamento do Firefox.
        const coberto = Math.max(
          ...(parte.matches('button') ? [caixa] : [...texto.getClientRects()])
            .filter(({ left, right }) => left < doBot.right && right > doBot.left)
            .map(({ top, bottom }) => Math.min(bottom, doBot.bottom) - Math.max(top, doBot.top)),
        );
        if (coberto > 0.1)
          achados.push(`${onde}: o bot cobre ${coberto} px de ${parte.textContent}`);
      }
    }
    if (alturas.size > 1 && Math.max(...alturas) - Math.min(...alturas) > 1)
      achados.push(`${innerWidth} px: alturas ${[...alturas]}`);
    return achados;
  });

const LARGURAS = [320, 360, 414, 600, 768, 899, 900, 1024, 1280, 1920];
/** O espaçamento que a WCAG 1.4.12 manda aceitar. */
const ESPACADO =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }';
/** A espera é no Node: dentro da página, ela trava no Firefox sem JavaScript. */
async function esperarFigtree(page: Page) {
  await page.evaluate(() => void document.fonts.load('800 40px Figtree'));
  await expect.poll(() => page.evaluate(() => document.fonts.check('800 40px Figtree'))).toBe(true);
}
/**
 * Quanto anda o texto que mais anda quando a Figtree chega, em cada largura. Antes dela, o Firefox
 * usa a Arial, e os outros, a reserva do fonte.css.
 */
async function empurroes(page: Page) {
  await esperarFigtree(page);
  const achados: string[] = [];
  for (const width of [320, 330, 345, 360, 768, 900, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const andou = await page.locator('#servicos').evaluate((secao) => {
      const folha = document.styleSheets[0];
      if (!folha) throw new Error('a página não tem estilo');
      const lugares = (fonte: string) => {
        folha.insertRule(`body, body * { font-family: ${fonte} !important; }`);
        const alto = secao.getBoundingClientRect().top;
        const textos = [...secao.querySelectorAll('h2, h3, p, .servicos-acoes')];
        const lugar = textos.map((texto) => texto.getBoundingClientRect().top - alto);
        lugar.push(secao.getBoundingClientRect().height);
        folha.deleteRule(0);
        return lugar;
      };
      const certos = lugares('Figtree');
      return ['Arial', '"Figtree reserva"'].map((fonte) => {
        const andaram = lugares(fonte).map((lugar, i) => Math.abs(lugar - (certos[i] ?? 0)));
        return { fonte, px: Math.round(Math.max(...andaram)) };
      });
    });
    // O mesmo limite do teste da página inteira, em moldura.spec.ts.
    for (const { fonte, px } of andou) if (px >= 3) achados.push(`${width} px, ${fonte}: ${px} px`);
  }
  return achados;
}
/**
 * Os textos que mudam de número de linhas entre a Figtree, a reserva e a Arial, com a letra no tamanho
 * certo ou maior e menor na medida da FOLGA.
 */
async function semFolga(page: Page) {
  await esperarFigtree(page);
  const achados: string[] = [];
  for (const width of [320, 330, 345, 360, 375, 390, 414, 600, 768, 820, 900, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    achados.push(
      ...(await page.locator('#servicos').evaluate((secao, folga) => {
        const seletor = '.servicos-item h3 button, .servicos-nome, .servicos-resumo';
        const textos = [...secao.querySelectorAll<HTMLElement>(seletor)];
        // O nome só tem a largura das letras: esticado, ele mostra o lugar que tem.
        for (const texto of textos) if (texto.matches('.servicos-nome')) texto.style.width = '100%';
        const medidas = textos.map((texto) => {
          const e = getComputedStyle(texto);
          return {
            texto,
            letra: parseFloat(e.fontSize),
            lugar: texto.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight),
            linhas: new Set<number>(),
          };
        });
        for (const { texto, lugar } of medidas)
          texto.style.cssText = `box-sizing: content-box; width: ${lugar}px; max-width: none; padding: 0; transition: none; line-height: 1`;
        for (const fonte of ['Figtree', '"Figtree reserva"', 'Arial'])
          for (const vezes of [1 / (1 + folga), 1, 1 + folga]) {
            for (const { texto, letra } of medidas) {
              texto.style.fontFamily = fonte;
              texto.style.fontSize = `${letra * vezes}px`;
            }
            for (const { texto, letra, linhas } of medidas)
              linhas.add(Math.round(texto.clientHeight / (letra * vezes)));
          }
        for (const { texto } of medidas) texto.removeAttribute('style');
        return medidas
          .filter(({ linhas }) => linhas.size > 1)
          .map(({ texto, linhas }) => `${innerWidth} px, ${[...linhas]}: ${texto.textContent}`);
      }, FOLGA)),
    );
  }
  return achados;
}
const fluxos = (page: Page) => page.locator('.servicos-cena-auto');
/**
 * Quanto cada fluxo já andou, em milissegundos, depois que a pausa ou a retomada se firma. Antes disso
 * o estado já diz "paused", e o tempo ainda muda um pouco.
 */
const tempos = (page: Page) =>
  fluxos(page).evaluate(async (cena) => {
    const andam = cena
      .getAnimations({ subtree: true })
      .filter((animacao) => (animacao as CSSAnimation).animationName === 'tela-auto-anda');
    await Promise.all(andam.map(({ ready }) => ready));
    return andam.map(({ currentTime, playState, effect }) => ({
      playState,
      tempo: Number(currentTime),
      voltas: effect?.getTiming().iterations,
    }));
  });

for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  test.describe(`Serviços, em ${caminho}`, () => {
    test('R-08: no computador, pelo teclado, Enter e espaço abrem uma frase e fecham a anterior', async ({
      page,
    }) => {
      const { itens } = textos.servicos;
      const aberta = page.locator('#servicos [aria-expanded="true"]');
      const resumo = page.locator('.servicos-resumo').filter({ visible: true });
      await page.setViewportSize({ width: 900, height: 800 });
      await page.goto(caminho);
      await esperarMovimento(page);
      await frases(page).nth(1).press('Enter');
      await expect(aberta).toHaveText([itens[1].frase]);
      await expect(resumo).toHaveText([itens[1].resumo]);
      await frases(page).nth(2).press('Space');
      await expect(aberta).toHaveText([itens[2].frase]);
      await expect(resumo).toHaveText([itens[2].resumo]);
      await expect(frases(page).nth(2)).toBeFocused();
    });

    test('R-08: até 899 px, pelo teclado, Enter abre uma frase sem fechar a outra, e espaço a fecha', async ({
      page,
    }) => {
      const { itens } = textos.servicos;
      const aberta = page.locator('#servicos [aria-expanded="true"]');
      const resumo = page.locator('.servicos-resumo').filter({ visible: true });
      await page.setViewportSize({ width: 899, height: 800 });
      await page.goto(caminho);
      await esperarMovimento(page);
      await frases(page).nth(1).press('Enter');
      await expect(aberta).toHaveText([itens[0].frase, itens[1].frase]);
      await expect(resumo).toHaveText([itens[0].resumo, itens[1].resumo]);
      await frases(page).nth(1).press('Space');
      await expect(aberta).toHaveText([itens[0].frase]);
      await expect(resumo).toHaveText([itens[0].resumo]);
      await expect(frases(page).nth(1)).toBeFocused();
    });

    test('R-08, R-06, R-15: de 320 a 1920 px, nada é cortado nem coberto, e no computador a altura não muda', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarMovimento(page);
      const achados: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 800 });
        achados.push(...(await defeitos(page)));
      }
      expect(achados).toEqual([]);
    });

    // https://www.w3.org/WAI/WCAG22/Understanding/text-spacing
    test('R-14: com o texto mais espaçado, nada é cortado nem coberto', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarMovimento(page);
      await page.evaluate((regra) => document.styleSheets[0]?.insertRule(regra), ESPACADO);
      const achados: string[] = [];
      for (const width of [320, 360, 900, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        achados.push(...(await defeitos(page)));
      }
      expect(achados).toEqual([]);
    });

    test('R-15: a chegada da fonte não empurra os textos de Serviços', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarMovimento(page);
      expect(await empurroes(page)).toEqual([]);
    });

    test('R-15: cada texto de Serviços tem as mesmas linhas nas três fontes, com folga', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarMovimento(page);
      expect(await semFolga(page)).toEqual([]);
    });

    for (const { width, como, regra } of [
      { width: 320, como: 'com o texto de sempre', regra: '* {}' },
      { width: 320, como: 'com o texto mais espaçado', regra: ESPACADO },
      { width: 360, como: 'com o texto mais espaçado', regra: ESPACADO },
    ]) {
      test(`R-08, R-15: a ${width} px, ${como}, a ação e a pausa dos fluxos cabem no cartão`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(caminho);
        await page.evaluate((regra) => document.styleSheets[0]?.insertRule(regra), regra);
        const sobras = await page
          .locator('.servicos-aberto .servicos-painel')
          .evaluate((cartao) => {
            // O texto acaba 20 px antes da borda. A linha dos botões cresce com eles: não serve de medida.
            const fim = cartao.getBoundingClientRect().right - 20;
            const botoes = cartao.querySelectorAll('.servicos-acoes > *');
            return [...botoes].map((botao) => fim - botao.getBoundingClientRect().right);
          });
        expect(sobras).toHaveLength(2);
        expect(Math.min(...sobras), `${sobras}`).toBeGreaterThanOrEqual(-1);
      });
    }

    test('R-08, R-15: a 320 px, a pausa fica ao lado da ação nas três fontes, com folga', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(caminho);
      const sobras = await page
        .locator('#servico-1 .servicos-acoes')
        .evaluate(async (acoes, FOLGA) => {
          const [acao, pausa] = acoes.querySelectorAll<HTMLElement>('button, a');
          if (!acao || !pausa) throw new Error('faltam a ação e a pausa');
          const vao = parseFloat(getComputedStyle(acoes).columnGap);
          const medir = async (fonte: string) => {
            await document.fonts.load(`700 17px ${fonte}`);
            acao.style.fontFamily = fonte;
            return Math.floor(
              acoes.clientWidth - vao - pausa.offsetWidth - acao.offsetWidth * (1 + FOLGA),
            );
          };
          return [await medir('Figtree'), await medir('"Figtree reserva"'), await medir('Arial')];
        }, FOLGA);
      expect(Math.min(...sobras), `${sobras}`).toBeGreaterThanOrEqual(0);
    });

    for (const { i, cor, tema } of [
      { i: 1, cor: 'verde', tema: 'claro' },
      { i: 2, cor: 'mostarda', tema: 'escuro' },
      { i: 3, cor: 'lilás', tema: 'claro' },
      { i: 4, cor: 'cobalto', tema: 'escuro' },
      { i: 10, cor: 'laranja', tema: 'claro' },
    ] as const) {
      test(`R-14: o axe não acusa nada com a frase ${cor} aberta`, async ({ page }) => {
        await page.goto(caminho);
        await escolherTema(page, tema);
        await esperarMovimento(page);
        await frases(page).nth(i).click();
        await expect(frases(page).nth(i)).toHaveAttribute('aria-expanded', 'true');
        expect(await violacoesDoAxe(page)).toEqual([]);
      });
    }
  });
}

for (const { onde, demora } of [
  { onde: 'num aparelho rápido', demora: 0 },
  { onde: 'num aparelho lento', demora: 700 },
]) {
  test(`R-08: no computador, ${onde}, a frase escolhida fica na tela quando a de cima fecha`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await esperarMovimento(page);
    await semAncora(page);
    await levar(page, 10, 90);
    const { alturas, daSecao } = await alturasNaTroca(page, 10, demora);
    expect(Math.max(...daSecao) - Math.min(...daSecao), `${daSecao}`).toBeLessThanOrEqual(1);
    // Ela só sobe, até deixar lugar para o bot, e para ali.
    expect(Math.min(...alturas), `${alturas}`).toBeGreaterThanOrEqual(0);
    expect(Math.max(...alturas), `${alturas}`).toBeLessThanOrEqual(92);
    // O alvo é 70 px. O WebKit para em 73, e 3 px na parada não se percebem.
    expect(Math.abs((alturas.at(-1) ?? 0) - 70), `${alturas}`).toBeLessThanOrEqual(5);
  });
}

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 899, height: 1100 },
])
  test.describe(`na lista, a ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const { onde, demora } of [
      { onde: 'num aparelho rápido', demora: 0 },
      { onde: 'num aparelho lento', demora: 700 },
    ])
      test(`R-08: ${onde}, abrir uma frase não move a página, nem o título, nem o que está acima`, async ({
        page,
      }) => {
        await page.goto('/');
        await esperarMovimento(page);
        await chegarNaSecao(page);
        expect(await tocarEMedir(frases(page).nth(3), demora)).toEqual(NO_LUGAR);
        await expect(frases(page).nth(3)).toHaveAttribute('aria-expanded', 'true');
        await expect(frases(page).nth(0)).toHaveAttribute('aria-expanded', 'true');
      });

    test('R-08: a frase cortada pelo alto da tela abre sem mover a página', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/');
      await esperarMovimento(page);
      await chegarNaSecao(page);
      expect(await tocarEMedir(frases(page).nth(3), 0, CORTADO)).toEqual(NO_LUGAR);
      await expect(frases(page).nth(3)).toHaveAttribute('aria-expanded', 'true');
    });

    test('R-08: a frase cortada pelo alto da tela abre sem mover a página, com movimento reduzido', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await esperarMovimento(page);
      await chegarNaSecao(page);
      expect(await tocarEMedir(frases(page).nth(3), 0, CORTADO)).toEqual(NO_LUGAR);
      await expect(frases(page).nth(3)).toHaveAttribute('aria-expanded', 'true');
    });

    test('R-08: tocar na frase aberta a fecha, sem mover a página, nem o título, nem o que está acima', async ({
      page,
    }) => {
      await page.goto('/');
      await esperarMovimento(page);
      await chegarNaSecao(page);
      await tocarEMedir(frases(page).nth(3));
      expect(await tocarEMedir(frases(page).nth(3))).toEqual(NO_LUGAR);
      await expect(frases(page).nth(3)).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('.servicos-resumo').filter({ visible: true })).toHaveCount(1);
    });
  });

test('R-08: na lista, com duas frases abertas, os fluxos só andam à vista', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await esperarMovimento(page);
  await frases(page).nth(1).click();
  await fluxos(page).scrollIntoViewIfNeeded();
  await expect(fluxos(page)).toHaveClass(/fluxos-andando/);
  await expect(fluxos(page)).not.toHaveClass(/fluxos-pausados/);
  await frases(page).last().scrollIntoViewIfNeeded();
  await expect(fluxos(page)).toHaveClass(/fluxos-pausados/);
  await expect(frases(page).nth(0)).toHaveAttribute('aria-expanded', 'true');
});

test('R-08: o tablet que gira com várias frases abertas fica com a última tocada', async ({
  page,
}) => {
  await page.setViewportSize({ width: 899, height: 1100 });
  await page.goto('/');
  await esperarMovimento(page);
  await frases(page).nth(4).click();
  await frases(page).nth(2).click();
  await expect(page.locator('.servicos-resumo').filter({ visible: true })).toHaveCount(3);
  await page.setViewportSize({ width: 1100, height: 899 });
  await expect(page.locator('.servicos-resumo').filter({ visible: true })).toHaveText([
    pt.servicos.itens[2].resumo,
  ]);
  await expect(frases(page).nth(2)).toHaveAttribute('aria-disabled', 'true');
});

test('R-21: na lista, a frase tocada enquanto os blocos entram não faz o bot voltar no caminho', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await esperarMovimento(page);
  await expect(page.locator('.servicos-item[data-espera]')).toHaveCount(11);
  const { entrando, caminho } = await page.locator('.servicos-lista').evaluate(async (lista) => {
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    const bot = lista.querySelector<HTMLElement>('.bot');
    const quarta = lista.querySelectorAll('li')[3];
    const botao = quarta?.querySelector('button');
    if (!bot || !quarta || !botao) throw new Error('faltam partes de Serviços');
    lista.scrollIntoView({ block: 'start', behavior: 'instant' });
    while (quarta.getAnimations().length === 0) await quadro();
    const entrando = quarta.getAnimations().length > 0;
    botao.click();
    const caminho: number[] = [];
    for (let parados = 0; parados < 40; parados += 1) {
      await quadro();
      const y = Math.round(bot.offsetTop + parseFloat(bot.style.getPropertyValue('--y') || '0'));
      if (y !== caminho.at(-1)) parados = 0;
      caminho.push(y);
    }
    return { entrando, caminho };
  });
  expect(entrando).toBe(true);
  expect(caminho).toEqual(caminho.toSorted((a, b) => a - b));
  expect(caminho.at(-1)).toBeGreaterThan(caminho[0] ?? NaN);
});

test('R-08: no computador, abrir uma frase que continua à vista não rola a página', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await esperarMovimento(page);
  await page.evaluate(() => document.fonts.ready);
  const ultima = frases(page).last();
  const rolagem = () => page.evaluate(() => scrollY);
  // O clique na página, e não o do Playwright, que rolaria até o botão.
  const abrir = async (frase: Locator) => {
    await frase.evaluate((botao: HTMLButtonElement) => botao.click());
    await esperarRolagem(page);
  };
  await abrir(frases(page).nth(-2));
  await ultima.evaluate((botao) => botao.scrollIntoView({ block: 'nearest' }));
  await esperarRolagem(page);
  const antes = await rolagem();
  await abrir(ultima);
  const depois = await rolagem();
  const alto = await ultima.evaluate((botao) => botao.getBoundingClientRect().top);
  expect(alto).toBeGreaterThan(70);
  expect(Math.abs(depois - antes), `de ${antes} a ${depois}`).toBeLessThanOrEqual(1);
});

test('R-08: os quatro fluxos andam à vista, e o botão os para onde estão e os retoma', async ({
  page,
}) => {
  await page.goto('/');
  await esperarMovimento(page);
  await fluxos(page).scrollIntoViewIfNeeded();
  await expect
    .poll(async () => (await tempos(page)).map(({ playState }) => playState))
    .toEqual(Array(4).fill('running'));
  expect((await tempos(page)).map(({ voltas }) => voltas)).toEqual(Array(4).fill(Infinity));
  const pausa = page.getByRole('button', { name: 'Pausar os fluxos' });
  await pausa.click();
  await expect(pausa).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => (await tempos(page)).map(({ playState }) => playState))
    .toEqual(Array(4).fill('paused'));
  const parados = await tempos(page);
  await page.evaluate(() => new Promise((pronto) => setTimeout(pronto, 300)));
  expect(await tempos(page)).toEqual(parados);
  await pausa.press('Enter');
  await expect(pausa).toHaveAttribute('aria-pressed', 'false');
  // Do ponto em que pararam, e não do começo.
  await expect
    .poll(async () =>
      (await tempos(page)).every(({ tempo }, i) => tempo > (parados[i]?.tempo ?? 0)),
    )
    .toBe(true);
});

for (const width of [320, 899, 900])
  test(`R-08: a ${width} px, o fundo da frase aberta não passa da curva do cartão`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await esperarMovimento(page);
    await chegarNaSecao(page);
    const passa = await page.locator('.servicos-aberto').evaluate((item) => {
      const botao = item.querySelector('h3 button');
      const cartao = item.querySelector('h3');
      if (!botao || !cartao) throw new Error('não há frase aberta');
      const curva = parseFloat(getComputedStyle(item, '::before').borderTopLeftRadius);
      const raio = parseFloat(getComputedStyle(botao).borderTopLeftRadius);
      const x = botao.getBoundingClientRect().left - cartao.getBoundingClientRect().left;
      const y = botao.getBoundingClientRect().top - cartao.getBoundingClientRect().top;
      // O ponto do canto do botão mais perto do canto do cartão, a cada 5 graus.
      const longe = Array.from({ length: 19 }, (_, i) => (i * Math.PI) / 36).map((a) => {
        const dx = Math.max(0, curva - (x + raio - raio * Math.cos(a)));
        const dy = Math.max(0, curva - (y + raio - raio * Math.sin(a)));
        return Math.hypot(dx, dy) - curva;
      });
      return Math.max(...longe);
    });
    expect(passa).toBeLessThanOrEqual(0);
  });

test('R-14: o axe termina com os fluxos andando e outra frase aberta', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  await esperarMovimento(page);
  await fluxos(page).scrollIntoViewIfNeeded();
  await expect(fluxos(page)).toHaveClass(/fluxos-andando/);
  // Um passo a caminho do seguinte: a tela dele é pulada no meio da transição. No Firefox, o passo
  // muda sem transição.
  if (browserName !== 'firefox')
    await page.waitForFunction(() =>
      document
        .querySelector('.servicos-cena-auto')
        ?.getAnimations({ subtree: true })
        .some((animacao) => animacao instanceof CSSTransition),
    );
  await frases(page)
    .nth(1)
    .evaluate((botao: HTMLButtonElement) => botao.click());
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test('R-08: com movimento reduzido, os fluxos aparecem completos, sem o botão', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await esperarMovimento(page);
  await fluxos(page).scrollIntoViewIfNeeded();
  // Com a rolagem parada, a classe chega também aqui, e é o estilo que não anima.
  await expect(fluxos(page)).toHaveClass(/fluxos-andando/);
  await expect(page.locator('.servicos-pausa')).toBeHidden();
  expect(await tempos(page)).toEqual([]);
});

for (const width of [360, 1280]) {
  test(`R-14: a ${width} px, o contorno do foco da frase aberta cabe no cartão, e nada o cobre`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await esperarMovimento(page);
    // O teclado, e não o mouse, mostra o contorno.
    await frases(page).nth(1).press('Enter');
    await expect(frases(page).nth(1)).toHaveAttribute('aria-expanded', 'true');
    const { fora, cobertos } = await frases(page)
      .nth(1)
      .evaluate((botao) => {
        const { outlineOffset, outlineWidth, outlineStyle } = getComputedStyle(botao);
        const { left, right, top, bottom } = botao.getBoundingClientRect();
        const meio = parseFloat(outlineOffset) + parseFloat(outlineWidth) / 2;
        const pontos = [
          [(left + right) / 2, top - meio],
          [(left + right) / 2, bottom + meio],
          [left - meio, (top + bottom) / 2],
          [right + meio, (top + bottom) / 2],
        ] as const;
        return {
          fora:
            outlineStyle === 'solid' ? parseFloat(outlineOffset) + parseFloat(outlineWidth) : NaN,
          cobertos: pontos.filter(([x, y]) => document.elementFromPoint(x, y) !== botao).length,
        };
      });
    expect(fora).toBeLessThanOrEqual(0);
    expect(cobertos).toBe(0);
  });
}

test('R-14: reduzir o movimento com os fluxos andando os deixa completos', async ({ page }) => {
  await page.goto('/');
  await esperarMovimento(page);
  await fluxos(page).scrollIntoViewIfNeeded();
  await expect(fluxos(page)).toHaveClass(/fluxos-andando/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => tempos(page)).toEqual([]);
  await expect(page.locator('.servicos-pausa')).toBeHidden();
});

test('R-08: na lista, o que fecha encolhe aos poucos, com o texto ainda na conta da altura', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await esperarReact(page);
  await chegarNaSecao(page);
  // O primeiro toque liga as transições de Serviços.
  await tocarEMedir(frases(page).nth(3));
  expect(await alturaAoFechar(frases(page).nth(3))).toBeGreaterThan(0.95);
});

for (const tela of TELAS_DA_BUSCA)
  for (const { quando, antes, tag } of [
    { quando: 'na chegada', antes: 'about:blank', tag: ABRE_NA_CHEGADA },
    { quando: 'com a página aberta', antes: '/', tag: [] },
  ])
    test(
      `R-08: a ${tela.width} x ${tela.height}, ${quando}, o texto procurado abre o serviço e fica à vista`,
      { tag },
      async ({ page }) => {
        await page.setViewportSize(tela);
        await page.goto(antes);
        if (antes === '/') await esperarReact(page);
        const { frase, resumo } = pt.servicos.itens[7];
        await page.goto(enderecoDoTexto(resumo));
        await expect(page.getByRole('button', { name: frase, expanded: true })).toBeVisible();
        // O lugar que vale é o do fim: a altura que ainda cresce leva o texto embora. Inteiro, ele dá 0,998
        // no WebKit, que arredonda.
        await page.waitForFunction(() =>
          [...document.querySelectorAll('.servicos-lista, .servicos-item')].every(
            (parte) => parte.getAnimations().length === 0,
          ),
        );
        await expect(page.getByText(resumo)).toBeInViewport({ ratio: 0.99 });
        await expect(page.locator('.servicos-aberto')).toHaveCount(tela.width < 900 ? 2 : 1);
      },
    );

test('R-08: a busca do navegador acha o serviço fechado, sem ninguém tocar na página', async ({
  page,
}) => {
  await page.goto('/');
  await esperarReact(page);
  await expect.poll(() => acharNaPagina(page, pt.servicos.itens[7].resumo)).toBe(true);
});

test('R-08, R-14: quem espaça o texto com a página aberta não vê a seção mudar de altura a cada troca', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto('/en/');
  await esperarReact(page);
  await page.evaluate((regra) => document.styleSheets[0]?.insertRule(regra), ESPACADO);
  const alturas = await page.locator('.servicos-lista').evaluate(async (lista) => {
    const achadas = new Set<number>();
    for (const botao of lista.querySelectorAll<HTMLButtonElement>('h3 button')) {
      botao.click();
      // O React só mostra a mudança depois do clique.
      await new Promise((pronto) => setTimeout(pronto));
      achadas.add(Math.round(lista.getBoundingClientRect().height));
    }
    return [...achadas];
  });
  expect(alturas).toHaveLength(1);
});

test('R-08: a lista que vira computador já tem a altura da maior frase', async ({ page }) => {
  // Em inglês, a 920 px, o texto mais alto passa da cena, e é ele quem dá a altura da seção.
  const altura = () =>
    page.locator('.servicos-lista').evaluate((lista) => lista.getBoundingClientRect().height);
  await page.setViewportSize({ width: 920, height: 800 });
  await page.goto('/en/');
  await esperarReact(page);
  const noComputador = await altura();
  await page.setViewportSize({ width: 800, height: 800 });
  await page.goto('/en/');
  await esperarReact(page);
  await page.setViewportSize({ width: 920, height: 800 });
  await expect.poll(altura).toBeCloseTo(noComputador, 1);
});

test('R-08: a janela que muda no meio da subida do texto não deixa a seção mais alta', async ({
  page,
}) => {
  // Em inglês, a 920 px, o texto mais alto passa da cena, e é ele quem dá a altura da seção.
  await page.setViewportSize({ width: 920, height: 800 });
  await page.goto('/en/');
  await esperarMovimento(page);
  await chegarNaSecao(page);
  const altura = () =>
    page.locator('.servicos-lista').evaluate((lista) => lista.getBoundingClientRect().height);
  const antes = await altura();
  const maisAlto = await page.locator('.servicos-texto').evaluateAll((textos) => {
    const alturas = textos.map((texto) =>
      [...texto.children].reduce((soma, { clientHeight }) => soma + clientHeight, 0),
    );
    return alturas.indexOf(Math.max(...alturas));
  });
  await frases(page)
    .nth(maisAlto)
    .evaluate(async (botao: HTMLButtonElement) => {
      botao.click();
      await Promise.resolve();
      // A primeira parte já chegou, e a última ainda espera embaixo.
      const nome = botao.closest('li')?.querySelector('.servicos-nome');
      const [subida] = nome?.getAnimations() ?? [];
      if (!subida) throw new Error('o texto não está subindo');
      subida.finish();
      dispatchEvent(new Event('resize'));
    });
  await page.waitForFunction(
    () => document.querySelector('.servicos-lista')?.getAnimations().length === 0,
  );
  expect(await altura()).toBeCloseTo(antes, 1);
});

test('R-14: o serviço que fecha solta o Tab na hora, com o texto ainda ao alcance da busca', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await esperarReact(page);
  await frases(page).first().click();
  await expect(frases(page).first()).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.servicos-acoes').first()).toBeHidden();
  await expect.poll(() => acharNaPagina(page, pt.servicos.itens[0].resumo)).toBe(true);
});

test('R-08: no papel, os onze serviços aparecem, com letra escura e sem fundo', async ({
  page,
}) => {
  await page.goto('/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.servicos-resumo').filter({ visible: true })).toHaveCount(11);
  const cores = await page
    .locator('#servicos :is(h3 button, .servicos-nome, .servicos-resumo)')
    .evaluateAll((partes) => [...new Set(partes.map((parte) => getComputedStyle(parte).color))]);
  expect(cores).toEqual(['rgb(27, 22, 19)']);
});

test('R-15: na abertura da página, nada de Serviços muda de tamanho aos poucos', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const medidas: string[] = [];
    Object.assign(window, { medidas });
    addEventListener('transitionrun', ({ propertyName }) => {
      if (/padding|grid|clip/.test(propertyName)) medidas.push(propertyName);
    });
  });
  const medidas = () => page.evaluate(() => (window as unknown as { medidas: string[] }).medidas);
  // A seção não existe antes do estilo: o script da abertura vem depois dele e segura o resto do HTML
  // até ele chegar. Quem confere essa ordem é o src/gerar.test.ts.
  await page.goto('/');
  await esperarMovimento(page);
  expect(await medidas()).toEqual([]);
  // E a escolha, sim, abre aos poucos.
  await frases(page).nth(1).click();
  await expect.poll(medidas).toContain('grid-template-rows');
});

test('R-08: voltar pelo histórico ao meio da seção deixa a pessoa onde estava', async ({
  page,
}) => {
  await page.goto('/');
  await esperarMovimento(page);
  await page.evaluate(() => document.fonts.ready);
  await levar(page, 8, 300);
  const altura = () =>
    frases(page)
      .nth(8)
      .evaluate((botao) => Math.round(botao.getBoundingClientRect().top));
  // O navegador só guarda o lugar um pouco depois de a rolagem parar.
  await page.evaluate(() => new Promise((pronto) => setTimeout(pronto, 500)));
  await page.goto('/404.html');
  await page.goBack();
  await esperarMovimento(page);
  await expect.poll(async () => Math.abs((await altura()) - 300)).toBeLessThanOrEqual(30);
});

test.describe('se o arquivo do movimento não chega', () => {
  test.use({ interage: false });

  test('R-08, R-14: na lista, a frase abre no lugar, e a página não anda', async ({
    page,
    guarda,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route(/\/movimentos-[^/]+\.js$/, (rota) => rota.abort());
    await page.goto('/');
    await esperarReact(page);
    const falhou = page.waitForEvent('requestfailed');
    await chegarNaSecao(page);
    await falhou;
    expect(await tocarEMedir(frases(page).nth(3))).toEqual(NO_LUGAR);
    await expect(page.locator('#servico-4 .servicos-resumo')).toBeVisible();
    // O navegador escreve no console o arquivo que faltou, e só isso.
    expect(
      (await guarda.recolher()).filter((aviso) => !/^console: .*(load|fetch)/i.test(aviso)),
    ).toEqual([]);
  });

  test('R-08, R-14: no computador, a seção fica inteira, a frase abre e continua na tela, e a pausa não aparece', async ({
    page,
    guarda,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.route(/\/movimentos-[^/]+\.js$/, (rota) => rota.abort());
    await page.goto('/');
    await esperarReact(page);
    await semAncora(page);
    const falhou = page.waitForEvent('requestfailed');
    await levar(page, 10, 90);
    await falhou;
    await expect(page.locator('#servicos [data-espera]')).toHaveCount(0);

    const { alturas, daSecao } = await alturasNaTroca(page, 10, 0);
    await expect(frases(page).nth(10)).toHaveAttribute('aria-expanded', 'true');
    await expect(frases(page).nth(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.servicos-aberto .servicos-resumo')).toBeVisible();
    expect(Math.max(...daSecao) - Math.min(...daSecao), `${daSecao}`).toBeLessThanOrEqual(1);
    expect(Math.min(...alturas), `${alturas}`).toBeGreaterThanOrEqual(0);
    expect(Math.abs((alturas.at(-1) ?? 0) - 70), `${alturas}`).toBeLessThanOrEqual(5);

    // De volta à automação: os fluxos completos, e nada no lugar da pausa.
    await frases(page).nth(0).click();
    await fluxos(page).scrollIntoViewIfNeeded();
    await expect(fluxos(page)).not.toHaveClass(/fluxos-/);
    await expect(page.locator('.servicos-pausa')).toBeHidden();
    expect(
      await page.locator('.servicos-pausa').evaluate((botao: HTMLElement) => {
        botao.focus();
        return [document.activeElement === botao, botao.offsetWidth];
      }),
    ).toEqual([false, 44]);
    // O navegador escreve no console o arquivo que faltou, e só isso.
    expect(
      (await guarda.recolher()).filter((aviso) => !/^console: .*(load|fetch)/i.test(aviso)),
    ).toEqual([]);
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const caminho of ['/', '/en/'])
    test(`R-15: em ${caminho}, a chegada da fonte não empurra os textos de Serviços`, async ({
      page,
    }) => {
      await page.goto(caminho);
      expect(await empurroes(page)).toEqual([]);
    });

  test('R-08: as onze frases aparecem abertas, com os fluxos completos e sem o botão', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('.servicos-resumo').filter({ visible: true })).toHaveText(
      pt.servicos.itens.map(({ resumo }) => resumo),
    );
    await expect(page.locator('.servicos-pausa')).toBeHidden();
    await expect(page.locator('.servicos-cena-auto .tela-auto-fluxo')).toHaveCount(4);
  });
});
