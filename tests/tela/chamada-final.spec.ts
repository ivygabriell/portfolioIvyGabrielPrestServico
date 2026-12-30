// A chamada final no navegador (R-13, R-14, R-21). As contas e as interrupções estão em
// src/secoes/chamada-final/placa.test.ts.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { avistar, pararRelogio, rolarAte } from './apoio/relogio';
import { expect, test } from './apoio/tela';

const PAGINAS = [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
];

const cena = (page: Page) => page.locator('.chamada-cena');
const botao = (page: Page) => page.locator('.placa .botao');

/** Abre a página e espera o script esconder a placa, que está fora da tela. */
async function abrir(page: Page, caminho = '/') {
  await page.goto(caminho);
  await page.evaluate(() => document.fonts.ready);
  await expect(cena(page)).toHaveAttribute('data-placa', 'fora');
}

/** Rola até o fim e espera a placa chegar. */
async function verChegar(page: Page) {
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(cena(page)).not.toHaveAttribute('data-placa', { timeout: 10_000 });
}

for (const { caminho, textos } of PAGINAS) {
  test(`R-13: em ${caminho}, a placa chega de fora em até 3 s, sem rolagem lateral, e o botão funciona`, async ({
    page,
  }) => {
    await page.clock.install();
    await abrir(page, caminho);
    await pararRelogio(page);
    await rolarAte(cena(page), 'end');
    // Os 3 s são os do relógio da página: o do computador contaria também a demora dele.
    const passos: { marca?: string; x: number; lateral: number }[] = [];
    do {
      await page.clock.runFor(50);
      passos.push(
        await cena(page).evaluate((parte: HTMLElement) => {
          scrollBy(50, 0);
          const x = parte.querySelector('.placa')?.getBoundingClientRect().right ?? NaN;
          return { marca: parte.dataset.placa, x, lateral: scrollX };
        }),
      );
    } while (passos.at(-1)?.marca && passos.length * 50 < 3000);
    expect(passos.at(-1)?.marca).toBeUndefined();
    expect(passos.find(({ marca }) => marca === 'vindo')?.x).toBeLessThan(0);
    expect(Math.max(...passos.map(({ lateral }) => lateral))).toBe(0);
    await botao(page).click();
    await expect(page.getByRole('status')).toHaveText(textos.aviso);
  });

  for (const colorScheme of ['light', 'dark'] as const)
    test(`R-14: em ${caminho}, no tema ${colorScheme}, o axe não acusa nada depois da chegada`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await abrir(page, caminho);
      await verChegar(page);
      await expect(page.locator('.placa .letras')).toHaveCount(0);
      await expect(page.locator('.placa')).toHaveCSS('opacity', '1');
      expect(await violacoesDoAxe(page)).toEqual([]);
    });
}

test('R-13: o teclado alcança o botão antes de a placa chegar, e ele fica visível', async ({
  page,
}) => {
  await abrir(page);
  // Uma tecla antes, para o navegador contar o foco como o do teclado.
  await page.keyboard.press('Tab');
  const visto = await botao(page).evaluate((elemento) => {
    elemento.focus();
    const { left, right } = elemento.getBoundingClientRect();
    return {
      aVista: elemento.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      naLargura: left >= 0 && right <= innerWidth,
      contorno: getComputedStyle(elemento).outlineStyle,
    };
  });
  expect(visto).toEqual({ aVista: true, naLargura: true, contorno: 'solid' });
  await expect(botao(page)).toBeInViewport({ ratio: 1 });
});

test('R-21: no caminho, cada letra da cópia fica em cima da letra do título', async ({ page }) => {
  await abrir(page);
  const distancia = await page.evaluate(async () => {
    const titulo = document.querySelector('.placa h2');
    const texto = titulo?.firstChild;
    if (!titulo || !texto) throw new Error('sem o título');
    // No fim da página, num celular, o título já teria saído por cima.
    titulo.closest('.chamada-cena')?.scrollIntoView({ block: 'center' });
    const inicio = performance.now();
    while (!titulo.querySelector('.letras') && performance.now() - inicio < 4000)
      await new Promise((pronto) => requestAnimationFrame(pronto));
    const visiveis = [...(texto.textContent ?? '')].flatMap((letra, i) =>
      letra.trim() ? [i] : [],
    );
    const trecho = document.createRange();
    const distancias = [...titulo.querySelectorAll('.letras i')].map((copia, i) => {
      const lugar = visiveis[i] ?? 0;
      trecho.setStart(texto, lugar);
      trecho.setEnd(texto, lugar + 1);
      // O canto, e não o centro: a cópia não tem o ajuste de espaço com a letra vizinha.
      const [daCopia, doTexto] = [copia.getBoundingClientRect(), trecho.getBoundingClientRect()];
      return Math.hypot(daCopia.left - doTexto.left, daCopia.top - doTexto.top);
    });
    return distancias.length > 0 ? Math.max(...distancias) : Infinity;
  });
  expect(distancia).toBeLessThan(0.5);
});

for (const beirada of [12, 90, 160])
  test(`R-13: com a rolagem parada e ${beirada} px à vista, a placa não fica escondida`, async ({
    page,
  }) => {
    await page.clock.install();
    await abrir(page);
    await pararRelogio(page);
    await cena(page).evaluate((parte, visivel) => {
      const top = parte.getBoundingClientRect().top - innerHeight + visivel;
      scrollBy({ top, behavior: 'instant' });
    }, beirada);
    await avistar(cena(page));
    // A placa parte depois de 1 s de página parada.
    await page.clock.runFor(1100);
    await expect(cena(page)).not.toHaveAttribute('data-placa', 'fora');
  });

test('R-13: no papel e com movimento reduzido, a placa está no lugar', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('.placa')).toHaveCSS('opacity', '0');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.placa')).toHaveCSS('opacity', '1');
  await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' });
  await expect(page.locator('.placa')).toHaveCSS('opacity', '1');
  await expect(cena(page)).not.toHaveAttribute('data-placa');
});

test('R-05: a placa e os bots não cobrem o aviso', async ({ page }) => {
  await abrir(page);
  await verChegar(page);
  await cena(page).evaluate((parte) => parte.scrollIntoView({ block: 'end' }));
  await botao(page).click();
  const aviso = page.getByRole('status');
  await expect(aviso).toHaveCSS('opacity', '1');
  const coberto = await aviso.evaluate((elemento) => {
    // Ele deixa o clique passar: sem isto, o navegador não o acharia no ponto.
    elemento.style.pointerEvents = 'auto';
    const { left, top, width, height } = elemento.getBoundingClientRect();
    return [0.1, 0.5, 0.9].filter(
      (parte) =>
        !elemento.contains(document.elementFromPoint(left + width * parte, top + height / 2)),
    );
  });
  expect(coberto).toEqual([]);
});
