// Com o movimento reduzido, nada se move no site inteiro (R-14): nem agora, nem no que uma escolha
// faria começar. Uma seção nova entra nesta conta sozinha.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { segurarAviso } from './apoio/aviso';
import { botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 360, height: 640 } });

/** Toda transição ou animação que o estilo permite, que corre agora ou que um script pediu. */
function movimentos(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const partes = [...document.querySelectorAll('*')].flatMap((elemento) =>
      [null, '::before', '::after'].map((pseudo) => {
        const { transitionDuration, animationName } = getComputedStyle(elemento, pseudo);
        const nome = `${elemento.tagName}.${elemento.getAttribute('class')}${pseudo ?? ''}`;
        return { nome, parado: /^[0s, ]+$/.test(transitionDuration) && animationName === 'none' };
      }),
    );
    // A regra do base.css não alcança a animação escrita dentro do SVG.
    const noSvg = document.querySelectorAll('animate, animateMotion, animateTransform, set');
    const { pedidas = [] } = window as { pedidas?: Set<string> };
    return [
      ...partes.filter(({ parado }) => !parado).map(({ nome }) => `estilo: ${nome}`),
      ...document.getAnimations().map(({ playState }) => `correndo: ${playState}`),
      ...[...noSvg].map(({ tagName }) => `SVG: ${tagName}`),
      ...[...pedidas].map((nome) => `script: ${nome}`),
    ];
  });
}

/** Passa por todas as seções. Cada espera usa o observador do navegador, que avisa também a página. */
async function rolarAteOFim(page: Page) {
  for (const parte of await page.locator('main > section, footer').all()) {
    await parte.scrollIntoViewIfNeeded();
    await expect(parte).toBeInViewport();
  }
}

test.beforeEach(async ({ page }) => {
  // Guarda também o que termina antes de a página ser lida, e o quadro que um laço pede.
  await page.addInitScript(() => {
    const pedidas = new Set<string>();
    Object.assign(window, { pedidas });
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...argumentos) {
      pedidas.add(this.tagName);
      return original.apply(this, argumentos);
    };
    const pedirQuadro = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (quadro) => {
      pedidas.add('requestAnimationFrame');
      return pedirQuadro(quadro);
    };
  });
});

for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  test(`R-14: em ${caminho}, nada se move, nem com o menu aberto, o aviso ou a rolagem`, async ({
    page,
  }) => {
    await page.goto(caminho);
    expect(await movimentos(page)).toEqual([]);

    await botaoDoMenu(page).click();
    await expect(page.locator('#cabecalho-lista')).toBeVisible();
    expect(await movimentos(page)).toEqual([]);

    await page.keyboard.press('Escape');
    await segurarAviso(page);
    await page.locator('.topo').getByRole('button', { name: textos.comecar }).click();
    await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
    expect(await movimentos(page)).toEqual([]);

    await page.getByRole('button', { name: textos.temaEscuro }).click();
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
    expect(await movimentos(page)).toEqual([]);

    await rolarAteOFim(page);
    expect(await movimentos(page)).toEqual([]);
  });
}

test('R-14: uma transição e uma animação postas de propósito são acusadas', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.styleSheets[0]?.insertRule('.topo::after { transition: 1s !important; }');
    document.querySelector('h1')?.animate({ opacity: [0, 1] }, 60_000);
  });
  expect(await movimentos(page)).toEqual([
    'estilo: SECTION.topo::after',
    'correndo: running',
    'script: H1',
  ]);
});

test('R-14: um laço que só começa quando a seção entra na tela é acusado', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const observador = new IntersectionObserver((entradas) => {
      if (entradas.at(-1)?.isIntersecting) requestAnimationFrame(() => {});
    });
    observador.observe(document.querySelector('#quem') ?? document.body);
  });
  expect(await movimentos(page)).toEqual([]);
  await rolarAteOFim(page);
  expect(await movimentos(page)).toEqual(['script: requestAnimationFrame']);
});

test('R-14: uma animação escrita dentro do SVG é acusada', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const nomes = ['animate', 'animateMotion', 'animateTransform', 'set'];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.append(...nomes.map((nome) => document.createElementNS(svg.namespaceURI, nome)));
    document.body.append(svg);
  });
  expect(await movimentos(page)).toEqual([
    'SVG: animate',
    'SVG: animateMotion',
    'SVG: animateTransform',
    'SVG: set',
  ]);
});
