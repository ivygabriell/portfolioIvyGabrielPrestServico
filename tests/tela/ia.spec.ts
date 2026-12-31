// A seção IA na sua operação (R-20, R-21, R-14), no navegador. O caminho do bot e as interrupções
// estão em src/secoes/ia/*.test.ts*.
import type { Page } from '@playwright/test';
import { DURACAO } from '../../src/secoes/ia/percurso';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { esperarMarca } from './apoio/marca';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

const PAGINAS = [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
];
const LARGURAS = [320, 360, 900, 1280, 1920];

const cena = (page: Page) => page.locator('.ia-cena');
const bot = (page: Page) => page.locator('.ia .bot');

/** Quanto, em pixels, o corpo do bot está longe do lugar vago. */
const distancia = (page: Page) =>
  cena(page).evaluate((elemento) => {
    const [corpo, lugar] = ['.bot', '.ia-vago i'].map((parte) =>
      elemento.querySelector(parte)?.getBoundingClientRect(),
    );
    if (!corpo || !lugar) return Infinity;
    const lados = ['left', 'top', 'right', 'bottom'] as const;
    return Math.max(...lados.map((lado) => Math.abs(corpo[lado] - lugar[lado])));
  });

/** Quanto, em pixels, os pés do bot estão longe do meio da borda de cima deste bloco. */
const distanciaDoBloco = (page: Page, indice: number) =>
  cena(page).evaluate((elemento, indice) => {
    const corpo = elemento.querySelector('.bot')?.getBoundingClientRect();
    const bloco = elemento.querySelectorAll('.ia-bloco')[indice]?.getBoundingClientRect();
    if (!corpo || !bloco) return Infinity;
    return Math.hypot(
      corpo.left + corpo.width / 2 - bloco.left - bloco.width / 2,
      corpo.bottom - bloco.top,
    );
  }, indice);

/** O tamanho das duas barras que ligam o lugar vago aos vizinhos. */
const ligacoes = (page: Page) =>
  page
    .locator('.ia-vago')
    .evaluate((vago) =>
      ['::before', '::after'].map((barra) => getComputedStyle(vago, barra).transform),
    );

/** Abre a página com a cena fora da tela, à espera. */
async function abrir(page: Page, caminho = '/') {
  await page.goto(caminho);
  await esperarMarca(page, '.ia-cena', 'data-cena', 'espera');
}

/** Rola de uma vez até pôr este ponto da cena, de 0 a 1, nesta altura da tela, também de 0 a 1. */
const rolar = (page: Page, seletor: string, ponto: number, altura: number) =>
  page.locator(seletor).evaluate(
    (parte, [ponto, altura]) => {
      const { top, height } = parte.getBoundingClientRect();
      const y = scrollY + top + height * ponto - innerHeight * altura;
      scrollTo({ top: y, behavior: 'instant' });
    },
    [ponto, altura] as const,
  );

/**
 * Abre a página e para o relógio no começo da procura. Com ele andando, uma máquina lenta desenha tão
 * poucos quadros que a medida nunca pega o bot onde ele deveria estar.
 */
async function pararNaProcura(page: Page) {
  await page.clock.install();
  await abrir(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await rolar(page, '.ia-cena', 0.5, 0.5);
  await expect
    .poll(
      async () => {
        await page.clock.runFor(50);
        return cena(page).getAttribute('data-cena');
      },
      { intervals: [50] },
    )
    .toBe('procura');
}

for (const width of LARGURAS) {
  test(`R-20: a ${width} px, o bot procura e termina no encaixe`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await pararNaProcura(page);
    expect(await distancia(page)).toBeGreaterThan(20);
    await page.clock.resume();
    await expect(cena(page)).toHaveAttribute('data-cena', 'encaixou', { timeout: 10_000 });
    expect(await distancia(page)).toBeLessThan(1);
    await expect(bot(page)).toHaveCSS('opacity', '1');
  });

  for (const { caminho } of PAGINAS) {
    test(`R-15: em ${caminho}, a ${width} px, nada sai da tela nem do bloco`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.goto(caminho);
      await page.evaluate(() => document.fonts.ready);
      const passam = await page
        .locator('.ia, .ia-cena, .ia-bloco')
        .evaluateAll((partes) =>
          partes
            .filter(
              ({ scrollWidth, clientWidth, scrollHeight, clientHeight, className }) =>
                scrollWidth > clientWidth ||
                (className.includes('ia-bloco') && scrollHeight > clientHeight),
            )
            .map(({ className, textContent }) => `${className}: ${textContent}`),
        );
      expect(passam).toEqual([]);
    });
  }
}

test('R-20: a cena cabe em 5 segundos, com a resposta dos blocos', async ({ page }) => {
  await abrir(page);
  // Lido na página, na hora do encaixe: numa máquina lenta, as animações já teriam acabado.
  const resposta = cena(page).evaluate(
    (elemento) =>
      new Promise<number>((pronto) => {
        const observador = new MutationObserver(() => {
          if (elemento.dataset.cena !== 'encaixou') return;
          observador.disconnect();
          const fins = elemento
            .getAnimations({ subtree: true })
            .map(({ effect }) => Number(effect?.getComputedTiming().endTime));
          pronto(Math.max(...fins));
        });
        observador.observe(elemento, { attributes: true });
      }),
  );
  await rolar(page, '.ia-cena', 0.5, 0.5);
  // A procura e, depois dela, o último bloco a responder. Na espera, antes disso, nada se move.
  const fim = await resposta;
  expect(fim).toBeGreaterThan(0);
  expect(DURACAO + fim).toBeLessThan(5000);
});

test('R-20: a tela que estreita no meio da procura não tira o bot de cima dos blocos', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await pararNaProcura(page);
  // Tão alta que a cena continua na tela: fora dela, a cena terminaria.
  await page.setViewportSize({ width: 360, height: 4000 });
  await expect.poll(() => page.evaluate(() => innerWidth)).toBe(360);
  // Parado em cada bloco, entre um salto e o outro: os tempos estão em src/secoes/ia/percurso.ts.
  await page.clock.runFor(800);
  expect(await distanciaDoBloco(page, 0)).toBeLessThan(1.5);
  await page.clock.runFor(1000);
  expect(await distanciaDoBloco(page, 1)).toBeLessThan(1.5);
  await page.clock.runFor(900);
  expect(await distanciaDoBloco(page, 2)).toBeLessThan(1.5);
  await expect(cena(page)).toHaveAttribute('data-cena', 'procura');
});

// O lugar vago é o que a espera esconde. Com 45% da cena à vista, ela começa logo; com menos, e
// qualquer pedaço dele na tela, depois de 1 s de página parada.
for (const { de, ponto, altura } of [
  { de: 'de cima', ponto: 0.1, altura: 1 },
  { de: 'de baixo', ponto: 0.9, altura: 0 },
]) {
  test(`R-21: quem para com só um pedaço do encaixe à vista, vindo ${de}, vê o bot chegar`, async ({
    page,
  }) => {
    await abrir(page);
    await rolar(page, '.ia-vago', ponto, altura);
    await expect(cena(page)).toHaveAttribute('data-cena', 'encaixou', { timeout: 10_000 });
    expect(await distancia(page)).toBeLessThan(1);
  });
}

test('R-21: o link direto mostra a cena pronta', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/#ia');
  await expect(cena(page)).toBeInViewport({ ratio: 1 });
  await expect(cena(page)).not.toHaveAttribute('data-cena', 'espera');
  await expect.poll(() => distancia(page)).toBeLessThan(1);
});

test('R-14: na espera, o papel e o movimento reduzido mostram a cena pronta', async ({ page }) => {
  await abrir(page);
  await expect(bot(page)).toHaveCSS('opacity', '0');
  await expect
    .poll(() => ligacoes(page))
    .toEqual(['matrix(0, 0, 0, 0, 0, 0)', 'matrix(0, 0, 0, 0, 0, 0)']);
  await page.emulateMedia({ media: 'print' });
  // Sem esperar: quem imprime não vê o fim de uma transição.
  expect(await ligacoes(page)).toEqual(['none', 'none']);
  await expect(bot(page)).toHaveCSS('opacity', '1');
  await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' });
  await expect(bot(page)).toHaveCSS('opacity', '1');
  expect(await distancia(page)).toBeLessThan(1);
});

test.describe('com movimento reduzido', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const width of LARGURAS) {
    test(`R-14: a ${width} px, a cena aparece pronta e não anda`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.goto('/');
      await rolar(page, '.ia-cena', 0.5, 0.5);
      await expect(cena(page)).toBeInViewport();
      await expect(bot(page)).toHaveCSS('opacity', '1');
      expect(await distancia(page)).toBeLessThan(1);
      await expect(cena(page)).not.toHaveAttribute('data-cena', 'procura');
    });
  }
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const { caminho, textos } of PAGINAS) {
    test(`R-20: em ${caminho}, o título, o texto e a cena pronta estão na página`, async ({
      page,
    }) => {
      await page.goto(caminho);
      await expect(page.getByRole('heading', { name: textos.ia.titulo })).toBeVisible();
      await expect(page.getByText(textos.ia.texto)).toBeVisible();
      await expect(bot(page)).toBeVisible();
      expect(await distancia(page)).toBeLessThan(1);
    });
  }
});

for (const { caminho, textos } of PAGINAS) {
  test(`R-20, R-14: em ${caminho}, o leitor de tela lê o título e o texto e ignora a cena`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await expect(page.locator('#ia')).toMatchAriaSnapshot(`
      - paragraph: ${JSON.stringify(textos.ia.rotulo)}
      - heading ${JSON.stringify(textos.ia.titulo)} [level=2]
      - paragraph: ${JSON.stringify(textos.ia.texto)}
      - button ${JSON.stringify(textos.comecar)}
    `);
    // O modelo acima aceita sobras: o que ele não diz também não pode ser lido.
    const lido = await page.locator('#ia').ariaSnapshot();
    expect(lido.split('\n').filter((linha) => /^- /.test(linha))).toHaveLength(4);
  });

  for (const tema of ['claro', 'escuro'] as const) {
    test(`R-14, R-18: em ${caminho}, no tema ${tema}, o axe não acusa nada depois da chegada`, async ({
      page,
    }) => {
      await abrir(page, caminho);
      await escolherTema(page, tema);
      await rolar(page, '.ia-cena', 0.5, 0.5);
      await expect(cena(page)).toHaveAttribute('data-cena', 'encaixou', { timeout: 10_000 });
      expect(await violacoesDoAxe(page)).toEqual([]);
    });
  }
}
