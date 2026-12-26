// Com o movimento reduzido, nada se move no site inteiro (R-14): nem agora, nem no que uma escolha
// faria começar. Uma seção nova entra nesta conta sozinha.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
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
    const { pedidas = [] } = window as { pedidas?: string[] };
    return [
      ...partes.filter(({ parado }) => !parado).map(({ nome }) => `estilo: ${nome}`),
      ...document.getAnimations().map(({ playState }) => `correndo: ${playState}`),
      ...pedidas.map((nome) => `script: ${nome}`),
    ];
  });
}

test.beforeEach(async ({ page }) => {
  // Guarda também a animação curta, que termina antes de a página ser lida.
  await page.addInitScript(() => {
    const pedidas: string[] = [];
    Object.assign(window, { pedidas });
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...argumentos) {
      pedidas.push(this.tagName);
      return original.apply(this, argumentos);
    };
  });
});

for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  test(`R-14: em ${caminho}, nada se move, nem com o menu aberto nem com o aviso`, async ({
    page,
  }) => {
    await page.goto(caminho);
    expect(await movimentos(page)).toEqual([]);

    await botaoDoMenu(page).click();
    await expect(page.locator('#cabecalho-lista')).toBeVisible();
    expect(await movimentos(page)).toEqual([]);

    await page.keyboard.press('Escape');
    await page.locator('.topo').getByRole('button', { name: textos.pedirOrcamento }).click();
    await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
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
