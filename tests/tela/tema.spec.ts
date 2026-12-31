// O tema claro e o escuro (R-18), nas duas línguas e na página não encontrada.
import type { Locator, Page } from '@playwright/test';
import sharp from 'sharp';
import { DURACAO_DO_AVISO } from '../../src/conversa';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { semAbertura } from './apoio/abertura';
import { segurarAviso } from './apoio/aviso';
import { violacoesDoAxe } from './apoio/axe';
import { abrirMenu, botaoDoMenu, tab } from './apoio/menu';
import { ESCURECE_SOZINHO } from './apoio/motores';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

const PAPEL = { claro: 'rgb(251, 247, 240)', escuro: 'rgb(27, 22, 19)' };
const botaoDeTema = (page: Page) =>
  page.getByRole('button', { name: /^(Tema escuro|Dark theme)$/ });
const fundo = (page: Page) => page.locator('body');

/** O contraste entre duas cores opacas, pela conta da WCAG. */
function contraste(uma: string, outra: string): number {
  const luz = (cor: string) => {
    const [r = 0, g = 0, b = 0] = (cor.match(/[\d.]+/g) ?? [])
      .map((parte) => Number(parte) / 255)
      .map((parte) => (parte <= 0.04045 ? parte / 12.92 : ((parte + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };
  const [maior = 0, menor = 1] = [luz(uma), luz(outra)].sort((a, b) => b - a);
  return maior / menor;
}

/** A maior mudança num canal de cor, de 0 a 255, entre duas capturas do mesmo tamanho. */
async function maiorMudanca(antes: Buffer, depois: Buffer): Promise<number> {
  const canais = (captura: Buffer) => sharp(captura).removeAlpha().raw().toBuffer();
  const [uns, outros] = await Promise.all([canais(antes), canais(depois)]);
  expect(outros).toHaveLength(uns.length);
  return uns.reduce((maior, canal, i) => Math.max(maior, Math.abs(canal - (outros[i] ?? 0))), 0);
}

const coresDe = (parte: Locator) =>
  parte.evaluate((elemento) => {
    const { color, backgroundColor, outlineColor } = getComputedStyle(elemento);
    return { texto: color, fundo: backgroundColor, contorno: outlineColor };
  });

for (const [aparelho, colorScheme] of [['claro', 'light'] as const, ['escuro', 'dark'] as const]) {
  test.describe(`com o aparelho no ${aparelho}`, () => {
    test.use({ colorScheme });

    /** O script nunca chega: o que está na tela é a primeira pintura. */
    const semScript = async (page: Page) => {
      await page.route('**/*.js', () => {});
      await semAbertura(page);
    };
    const conferirClaro = async (page: Page) => {
      await expect(page.getByRole('main')).toBeVisible();
      await expect(fundo(page)).toHaveCSS('background-color', PAPEL.claro);
      await expect(page.locator('html')).toHaveCSS('color-scheme', /light/);
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    };

    for (const caminho of ['/', '/en/'])
      test(`R-18: ${caminho} já nasce no claro, antes de qualquer script`, async ({ page }) => {
        await semScript(page);
        await page.goto(caminho, { waitUntil: 'commit' });
        await conferirClaro(page);
      });

    for (const caminho of ['/nao-existe/', '/en/nao-existe/'])
      test(`R-16, R-18: ${caminho} já nasce no claro, antes de qualquer script`, async ({
        page,
        guarda,
      }) => {
        await semScript(page);
        await guarda.abrir404(page, caminho, { waitUntil: 'commit' });
        await conferirClaro(page);
      });

    test('R-18: antes de o estilo chegar, a página vazia já é clara', async ({ page }) => {
      await page.goto('/');
      // Sem o estilo do site, a letra é a que o navegador escolhe para o fundo dele.
      await page.evaluate(() => {
        for (const folha of document.styleSheets) folha.disabled = true;
      });
      await expect
        .poll(async () => contraste((await coresDe(fundo(page))).texto, 'rgb(255, 255, 255)'))
        .toBeGreaterThan(15);
    });

    test('R-18: a barra do navegador tem a cor da página, também depois da troca', async ({
      page,
    }) => {
      const barra = () =>
        page.evaluate(() => {
          const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
          const amostra = document.body.appendChild(document.createElement('i'));
          amostra.style.color = metas.find(({ media }) => matchMedia(media).matches)?.content ?? '';
          const cor = getComputedStyle(amostra).color;
          amostra.remove();
          return cor;
        });
      await page.goto('/');
      expect(await barra()).toBe(PAPEL.claro);
      await botaoDeTema(page).click();
      await expect.poll(barra).toBe(PAPEL.escuro);
    });

    test('R-18: o botão começa solto, o primeiro toque leva ao escuro, e a página reaberta volta ao claro', async ({
      page,
    }) => {
      await page.goto('/');
      await expect(botaoDeTema(page)).toHaveAttribute('aria-pressed', 'false');
      await botaoDeTema(page).click();
      await expect(botaoDeTema(page)).toHaveAttribute('aria-pressed', 'true');
      await expect(fundo(page)).toHaveCSS('background-color', PAPEL.escuro);
      await page.reload();
      await expect(fundo(page)).toHaveCSS('background-color', PAPEL.claro);
    });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-18: a página é clara, e o botão não aparece', async ({ page, guarda }) => {
        for (const caminho of ['/', '/en/']) {
          await page.goto(caminho);
          await expect(fundo(page)).toHaveCSS('background-color', PAPEL.claro);
          await expect(page.locator('.botao-de-tema')).toHaveCount(2);
          await expect(page.locator('.botao-de-tema:visible')).toHaveCount(0);
        }
        for (const caminho of ['/nao-existe/', '/en/nao-existe/']) {
          await guarda.abrir404(page, caminho);
          await expect(fundo(page)).toHaveCSS('background-color', PAPEL.claro);
          await expect(page.locator('.botao-de-tema:visible')).toHaveCount(0);
        }
      });
    });
  });
}

test('R-18: o aparelho que muda de tema com a página aberta não muda a página', async ({
  page,
}) => {
  await page.goto('/');
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches)).toBe(true);
  await expect(fundo(page)).toHaveCSS('background-color', PAPEL.claro);
  await expect(botaoDeTema(page)).toHaveAttribute('aria-pressed', 'false');
});

for (const tema of ['claro', 'escuro'] as const) {
  test.describe(`no tema ${tema}`, () => {
    test(
      'R-18: o navegador que escurece os sites sozinho não escurece a página nem as telas de exemplo',
      { tag: ESCURECE_SOZINHO },
      async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
        await page.goto('/');
        await escolherTema(page, tema);
        const navegador = await page.context().newCDPSession(page);
        const escurecer = (enabled: boolean) =>
          navegador.send('Emulation.setAutoDarkModeOverride', { enabled });
        // Uma foto que chegasse entre as duas capturas pareceria uma mudança de cor.
        await page.locator(':is(.topo, #servicos, #medida, #trabalhos) img').evaluateAll((fotos) =>
          Promise.all(
            (fotos as HTMLImageElement[]).map((foto) => {
              foto.loading = 'eager';
              return foto.decode();
            }),
          ),
        );
        // As partes da página com aparelhos: as telas deles ficam claras nos dois temas.
        for (const secao of ['.topo', '#servicos', '#medida .medida-desenho', '#trabalhos']) {
          await page
            .locator(secao)
            .first()
            .evaluate((parte) => parte.scrollIntoView());
          // Nesta ordem: a primeira troca redesenha a foto e a letra em cima dela, e as mudaria um pouco.
          await escurecer(true);
          const escurecendo = await page.screenshot();
          await escurecer(false);
          // Escurecer muda mais de 200.
          expect(await maiorMudanca(escurecendo, await page.screenshot()), secao).toBeLessThan(64);
        }
      },
    );

    test('R-14, R-18: o botão laranja tem contraste parado, com o mouse e com o foco', async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await escolherTema(page, tema);
      const botao = page.locator('.topo .botao');
      const parado = await coresDe(botao);
      expect(parado.fundo).toBe('rgb(242, 74, 29)');
      expect(contraste(parado.texto, parado.fundo)).toBeGreaterThanOrEqual(4.5);
      await botao.hover();
      const comMouse = await coresDe(botao);
      expect(comMouse.fundo).not.toBe(parado.fundo);
      expect(contraste(comMouse.texto, comMouse.fundo)).toBeGreaterThanOrEqual(4.5);
      await page.mouse.move(0, 0);
      // O Tab, e não o focus(): o contorno é só de quem usa o teclado.
      await page.locator('main').focus();
      await page.keyboard.press(tab(browserName));
      await expect(botao).toBeFocused();
      const { contorno } = await coresDe(botao);
      expect(contraste(contorno, PAPEL[tema])).toBeGreaterThanOrEqual(3);
    });

    test('R-06, R-18: os olhos de cada bot aparecem no corpo dele', async ({ page, guarda }) => {
      await guarda.abrir404(page, '/nao-existe/');
      await escolherTema(page, tema);
      const bots = await page.locator('.bot').evaluate((bot) =>
        ['cobalto', 'mostarda', 'laranja', 'verde', 'tinta'].map((cor) => {
          const copia = bot.cloneNode(true) as Element;
          copia.setAttribute('class', `bot bot-${cor}`);
          bot.after(copia);
          const preenche = (parte: string) =>
            getComputedStyle(copia.querySelector(parte) ?? copia).fill;
          const cores = { cor, corpo: preenche('circle'), olhos: preenche('path') };
          copia.remove();
          return cores;
        }),
      );
      const fracos = bots.filter(({ corpo, olhos }) => contraste(corpo, olhos) < 3);
      expect(fracos).toEqual([]);
      const tinta = bots.find(({ cor }) => cor === 'tinta');
      expect(tinta?.olhos).toBe(PAPEL[tema]);
      expect(tinta?.corpo).toBe(PAPEL[tema === 'claro' ? 'escuro' : 'claro']);
    });

    test('R-16, R-18: o primeiro 4 da página não encontrada tem contraste', async ({
      page,
      guarda,
    }) => {
      const COR = { claro: 'rgb(45, 79, 209)', escuro: 'rgb(143, 165, 238)' };
      await guarda.abrir404(page, '/nao-existe/');
      await escolherTema(page, tema);
      const quatro = page.locator('.nao-encontrada-numero > span').first();
      await expect(quatro).toHaveCSS('color', COR[tema]);
      expect(contraste(COR[tema], PAPEL[tema])).toBeGreaterThanOrEqual(3);
    });

    test('R-18: o que fica sempre claro não muda com o tema', async ({ page }) => {
      await page.goto('/');
      await escolherTema(page, tema);
      const cores = await page.evaluate(() => {
        const tela = document.body.appendChild(document.createElement('div'));
        tela.className = 'sempre-claro';
        tela.style.background = 'var(--papel)';
        const { color, backgroundColor, colorScheme } = getComputedStyle(tela);
        tela.remove();
        return { color, backgroundColor, colorScheme };
      });
      expect(cores).toEqual({
        color: PAPEL.escuro,
        backgroundColor: PAPEL.claro,
        colorScheme: expect.stringContaining('light'),
      });
    });
  });
}

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  test.describe(`em ${caminho}`, () => {
    test('R-18: o botão troca por clique e por teclado, e anuncia o estado', async ({ page }) => {
      await page.goto(caminho);
      const botao = page.getByRole('button', { name: textos.temaEscuro, exact: true });
      await expect(botao).toHaveCount(1);
      await expect(botao).toHaveAttribute('aria-pressed', 'false');
      await botao.click();
      await expect(botao).toHaveAttribute('aria-pressed', 'true');
      await expect(fundo(page)).toHaveCSS('background-color', PAPEL.escuro);
      await botao.press('Enter');
      await expect(botao).toHaveAttribute('aria-pressed', 'false');
      await expect(fundo(page)).toHaveCSS('background-color', PAPEL.claro);
      await botao.press('Space');
      await expect(botao).toHaveAttribute('aria-pressed', 'true');
      await expect(botao).toBeFocused();
    });

    // Uma medida da página inteira por teste: cada seção nova a deixa mais demorada.
    test('R-14, R-18: no escuro, o axe não acusa nada', async ({ page }) => {
      await page.goto(caminho);
      await escolherTema(page, 'escuro');
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test('R-14, R-18: no escuro, o axe não acusa nada com o menu aberto', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await page.goto(caminho);
      await escolherTema(page, 'escuro');
      await abrirMenu(page);
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test('R-14, R-18: no escuro, o axe não acusa nada com o aviso à vista', async ({ page }) => {
      // Só a contagem do aviso não corre: o axe não anda com o relógio parado.
      await page.addInitScript((duracao) => {
        const original = window.setTimeout.bind(window);
        const semOAviso = (acao: () => void, ms?: number) =>
          ms === duracao ? 0 : original(acao, ms);
        Object.assign(window, { setTimeout: semOAviso });
      }, DURACAO_DO_AVISO);
      await page.setViewportSize({ width: 360, height: 640 });
      await page.goto(caminho);
      await escolherTema(page, 'escuro');
      await page.locator('.topo').getByRole('button', { name: textos.comecar }).click();
      await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
      expect(await violacoesDoAxe(page)).toEqual([]);
    });

    test('R-14, R-16, R-18: na 404, o botão troca o tema, e o axe não acusa nada no escuro', async ({
      page,
      guarda,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await guarda.abrir404(page, `${caminho}nao-existe/`);
      await botaoDeTema(page).click();
      await expect(fundo(page)).toHaveCSS('background-color', PAPEL.escuro);
      expect(await violacoesDoAxe(page)).toEqual([]);
      const voltar = page.locator('main .botao');
      const parado = await coresDe(voltar);
      expect(contraste(parado.texto, parado.fundo)).toBeGreaterThanOrEqual(4.5);
      await voltar.hover();
      const comMouse = await coresDe(voltar);
      expect(comMouse.fundo).not.toBe(parado.fundo);
      expect(contraste(comMouse.texto, comMouse.fundo)).toBeGreaterThanOrEqual(4.5);
    });

    for (const tema of ['claro', 'escuro'] as const)
      test(`R-14, R-16, R-18: na 404, no tema ${tema}, o axe não acusa nada com o aviso à vista`, async ({
        page,
        guarda,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.setViewportSize({ width: 1280, height: 720 });
        await guarda.abrir404(page, `${caminho}nao-existe/`);
        await escolherTema(page, tema);
        await segurarAviso(page);
        await page.getByRole('banner').getByRole('button', { name: textos.comecar }).click();
        await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
        expect(await violacoesDoAxe(page)).toEqual([]);
        await expect(page.getByText(textos.aviso)).toBeVisible();
      });

    for (const width of [320, 360, 900, 1280]) {
      test(`R-14, R-18: a ${width} px, com o botão do som antes do do tema, o Tab segue a ordem da tela`, async ({
        page,
        browserName,
      }) => {
        await page.setViewportSize({ width, height: 720 });
        await page.goto(caminho);
        await expect(botaoDeTema(page)).toHaveCount(1);
        const cabecalho = page.getByRole('banner');
        const ajustes = cabecalho.locator('.botao-de-ajuste:visible');
        await expect(ajustes).toHaveCount(2);
        await expect(ajustes.first()).toHaveAccessibleName(textos.som);
        const caixas = await cabecalho.locator(':is(a, button):visible').evaluateAll((partes) =>
          partes.map((parte) => {
            const { left, right, top, bottom } = parte.getBoundingClientRect();
            return { left, right, meio: Math.round((top + bottom) / 2) };
          }),
        );
        const focados: number[] = [];
        await cabecalho.locator('.logo').focus();
        for (let vez = 0; vez < caixas.length; vez += 1) {
          focados.push(
            await page.evaluate(() => document.activeElement?.getBoundingClientRect().left ?? -1),
          );
          await page.keyboard.press(tab(browserName));
        }
        expect(await cabecalho.locator(':focus').count()).toBe(0);
        expect(focados).toEqual([...focados].sort((a, b) => a - b));
        // Numa linha só, dentro da tela e sem um por cima do outro.
        expect(new Set(caixas.map(({ meio }) => meio)).size).toBe(1);
        const naOrdem = [...caixas].sort((a, b) => a.left - b.left);
        const espacos = naOrdem.slice(1).map(({ left }, i) => left - (naOrdem[i]?.right ?? left));
        expect(Math.min(...espacos)).toBeGreaterThanOrEqual(7.5);
        expect(naOrdem.at(-1)?.right).toBeLessThanOrEqual(width);
      });
    }
  });
}

test('R-18: o botão mostra a lua no claro e o sol no escuro', async ({ page }) => {
  await page.goto('/');
  const desenho = (nome: string) => botaoDeTema(page).locator(`.botao-de-tema-${nome}`);
  await expect(desenho('lua')).toBeVisible();
  await expect(desenho('sol')).toBeHidden();
  await botaoDeTema(page).click();
  await expect(desenho('sol')).toBeVisible();
  await expect(desenho('lua')).toBeHidden();
});

test('R-18: no papel, a letra é sempre escura, também com a página no escuro', async ({ page }) => {
  await page.goto('/');
  await botaoDeTema(page).click();
  await expect(fundo(page)).toHaveCSS('color', PAPEL.claro);
  await page.emulateMedia({ media: 'print' });
  await expect(fundo(page)).toHaveCSS('color', PAPEL.escuro);
});

test('R-14, R-18: o desenho do botão tem contraste, também com o mouse', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await escolherTema(page, 'escuro');
  const parado = await coresDe(botaoDeTema(page));
  expect(contraste(parado.texto, parado.fundo)).toBeGreaterThanOrEqual(3);
  await botaoDeTema(page).hover();
  const comMouse = await coresDe(botaoDeTema(page));
  expect(contraste(comMouse.texto, comMouse.fundo)).toBeGreaterThanOrEqual(3);
});

test('R-14, R-18: no alto contraste, o botão tem contorno e desenho', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  const botao = botaoDeTema(page);
  await expect(botao).toHaveCSS('outline', /solid/);
  const { texto, fundo } = await coresDe(botao);
  expect(await botao.locator('svg').evaluate((svg) => getComputedStyle(svg).stroke)).toBe(texto);
  expect(texto).not.toBe(fundo);
});

/** Guarda cada animação que um script pede, com o alvo e os quadros. */
const guardarAnimacoes = (page: Page) =>
  page.addInitScript(() => {
    const pedidas: { alvo: string; recorte: string }[] = [];
    Object.assign(window, { pedidas });
    const original = Element.prototype.animate;
    Element.prototype.animate = function (quadros, opcoes) {
      const alvo = typeof opcoes === 'object' ? (opcoes.pseudoElement ?? '') : '';
      pedidas.push({ alvo, recorte: JSON.stringify(quadros) });
      return original.call(this, quadros, opcoes);
    };
  });
const animacoes = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { pedidas: { alvo: string; recorte: string }[] }).pedidas,
  );

test('R-21, R-18: a cor nova se espalha a partir do meio do botão', async ({ page }) => {
  await guardarAnimacoes(page);
  await page.goto('/');
  const caixa = await botaoDeTema(page).boundingBox();
  await botaoDeTema(page).click();
  // A abertura também anima, nas letras dela, que não são um pseudoelemento.
  const daTroca = async () => (await animacoes(page)).filter(({ alvo }) => alvo !== '');
  await expect.poll(async () => (await daTroca()).length).toBe(1);
  const [{ alvo, recorte } = { alvo: '', recorte: '' }] = await daTroca();
  expect(alvo).toBe('::view-transition-new(root)');
  const [x, y] =
    recorte
      .match(/at ([\d.]+)px ([\d.]+)px/)
      ?.slice(1)
      .map(Number) ?? [];
  expect(x).toBeCloseTo((caixa?.x ?? 0) + (caixa?.width ?? 0) / 2, 0);
  expect(y).toBeCloseTo((caixa?.y ?? 0) + (caixa?.height ?? 0) / 2, 0);
});

test('R-21, R-18: só o círculo se move na troca, sem o esmaecer do navegador', async ({ page }) => {
  await page.goto('/');
  await botaoDeTema(page).focus();
  // Tudo na página: ida e volta ao Node demorariam mais que o movimento.
  const troca = await page.evaluate(async () => {
    const naTroca = () =>
      document.getAnimations().flatMap(({ effect }) => {
        if (!(effect instanceof KeyframeEffect)) return [];
        const alvo = effect.pseudoElement ?? '';
        if (!/^::view-transition-(old|new)/.test(alvo)) return [];
        return [{ alvo, muda: effect.getKeyframes().map((quadro) => 'clipPath' in quadro) }];
      });
    (document.activeElement as HTMLElement).click();
    while (!naTroca().some(({ muda }) => muda.includes(true)))
      await new Promise((pronto) => requestAnimationFrame(pronto));
    const mistura = (alvo: string) => getComputedStyle(document.documentElement, alvo).mixBlendMode;
    return {
      animacoes: naTroca(),
      misturas: [mistura('::view-transition-old(root)'), mistura('::view-transition-new(root)')],
    };
  });
  expect(troca).toEqual({
    animacoes: [{ alvo: '::view-transition-new(root)', muda: [true, true] }],
    misturas: ['normal', 'normal'],
  });
});

// Pelo teclado: enquanto a cor se espalha, o navegador não entrega o clique à página.
for (const { vezes, final } of [
  { vezes: 2, final: 'claro' },
  { vezes: 3, final: 'escuro' },
]) {
  test(`R-18: ${vezes} toques seguidos de Enter trocam o tema ${vezes} vezes`, async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      const trocas: (string | undefined)[] = [];
      Object.assign(window, { trocas });
      const { dataset } = document.documentElement;
      addEventListener('troca-de-tema', () => trocas.push(dataset.tema));
    });
    const trocas = () => page.evaluate(() => (window as unknown as { trocas: string[] }).trocas);
    await botaoDeTema(page).focus();
    for (let vez = 0; vez < vezes; vez += 1) await page.keyboard.press('Enter');
    await expect.poll(trocas).toEqual(['escuro', 'claro', 'escuro'].slice(0, vezes));
    await expect(page.locator('html')).toHaveAttribute('data-tema', final);
  });
}

test('R-14, R-18: com movimento reduzido, a cor troca de uma vez', async ({ page }) => {
  await guardarAnimacoes(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await botaoDeTema(page).click();
  await expect(fundo(page)).toHaveCSS('background-color', PAPEL.escuro);
  expect(await animacoes(page)).toEqual([]);
});

test('R-04, R-18: no escuro, a lista do menu se destaca da página', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await escolherTema(page, 'escuro');
  await botaoDoMenu(page).click();
  const lista = await coresDe(page.locator('#cabecalho-lista'));
  expect(lista.fundo).toBe('rgb(46, 38, 33)');
  expect(contraste(lista.texto, lista.fundo)).toBeGreaterThanOrEqual(4.5);
});
