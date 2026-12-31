// A chamada final no navegador (R-13, R-14, R-21). As contas e as interrupções estão em
// src/secoes/chamada-final/placa.test.ts.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { segurarAviso } from './apoio/aviso';
import { violacoesDoAxe } from './apoio/axe';
import { esperarMarca } from './apoio/marca';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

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
  await esperarMarca(page, '.chamada-cena', 'data-placa', 'fora');
}

/**
 * Abre a página e para o relógio dela. Os tempos da placa são todos dele: as esperas e a viagem. Com
 * ele andando sozinho, uma máquina lenta contaria a própria demora como se fosse da placa.
 */
async function abrirParada(page: Page, caminho?: string) {
  await page.clock.install();
  await abrir(page, caminho);
  await page.clock.pauseAt(Date.now() + 60_000);
}

/** Passa o tempo da página até o que se espera acabar, e devolve o que ele viu. */
async function passarAte<Visto>(page: Page, espera: Promise<Visto>) {
  let acabou = false;
  const fim = espera.finally(() => (acabou = true));
  while (!acabou) {
    // A rolagem e os observadores são do navegador, fora deste relógio: chegam antes de ele andar.
    await page.evaluate(
      () =>
        new Promise<void>((pronto) => {
          new IntersectionObserver((_, observador) => {
            observador.disconnect();
            pronto();
          }).observe(document.body);
        }),
    );
    await page.clock.runFor(50);
  }
  return fim;
}

/** Rola até o fim e anota, a cada quadro até a placa chegar, o tempo, a posição e a rolagem lateral. */
const verChegar = (page: Page) =>
  page.evaluate(async () => {
    const parte = document.querySelector<HTMLElement>('.chamada-cena');
    const placa = document.querySelector('.placa');
    if (!parte || !placa) throw new Error('sem a placa');
    scrollTo(0, document.documentElement.scrollHeight);
    const inicio = performance.now();
    const quadros: { x: number; lateral: number }[] = [];
    while (parte.dataset.placa && performance.now() - inicio < 6000) {
      await new Promise((pronto) => requestAnimationFrame(pronto));
      scrollBy(50, 0);
      if (parte.dataset.placa === 'vindo')
        quadros.push({ x: placa.getBoundingClientRect().right, lateral: scrollX });
    }
    return { ms: performance.now() - inicio, quadros };
  });

for (const { caminho, textos } of PAGINAS) {
  test(`R-13: em ${caminho}, a placa chega de fora em até 3 s, sem rolagem lateral, e o botão funciona`, async ({
    page,
  }) => {
    await abrirParada(page, caminho);
    const { ms, quadros } = await passarAte(page, verChegar(page));
    expect(quadros[0]?.x).toBeLessThan(0);
    expect(ms).toBeLessThan(3000);
    expect(Math.max(...quadros.map(({ lateral }) => lateral))).toBe(0);
    await botao(page).click();
    await expect(page.getByRole('status')).toHaveText(textos.aviso);
  });

  for (const tema of ['claro', 'escuro'] as const)
    test(`R-14: em ${caminho}, no tema ${tema}, o axe não acusa nada depois da chegada`, async ({
      page,
    }) => {
      await abrir(page, caminho);
      await escolherTema(page, tema);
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
  await abrirParada(page);
  const medida = page.evaluate(async () => {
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
  expect(await passarAte(page, medida)).toBeLessThan(0.5);
});

for (const beirada of [12, 90, 160])
  test(`R-13: com a rolagem parada e ${beirada} px à vista, a placa não fica escondida`, async ({
    page,
  }) => {
    await abrirParada(page);
    const espera = cena(page).evaluate(async (parte, visivel) => {
      scrollBy(0, parte.getBoundingClientRect().top - innerHeight + visivel);
      const inicio = performance.now();
      while (parte.dataset.placa === 'fora' && performance.now() - inicio < 6000)
        await new Promise((pronto) => requestAnimationFrame(pronto));
      return performance.now() - inicio;
    }, beirada);
    expect(await passarAte(page, espera)).toBeLessThan(2000);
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
  await segurarAviso(page);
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
