// Sob medida no navegador (R-10, R-14, R-21). Quando a cena espera e começa está em
// src/secoes/sob-medida/cena.test.ts.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/tela';

const PAGINAS = [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
];

const cena = (page: Page) => page.locator('.medida');
const desenho = (page: Page) => page.locator('.medida-construido .medida-desenho');

/**
 * Abre a página e espera o script esvaziar a planta, que ainda está fora da tela. A cena que começa
 * fica parada no primeiro instante: ela dura 4,7 s, e acabaria antes de uma máquina lenta olhar.
 */
async function abrirNaEspera(page: Page, caminho = '/') {
  await page.goto(caminho);
  await expect(cena(page)).toHaveAttribute('data-cena', 'espera');
  await cena(page).evaluate((elemento) => {
    new MutationObserver(() => {
      if (elemento.getAttribute('data-cena') === 'constroi')
        elemento.getAnimations({ subtree: true }).forEach((animacao) => animacao.pause());
    }).observe(elemento, { attributeFilter: ['data-cena'] });
  });
}

/** Para a rolagem com esta parte do desenho à vista, de 0 a 1, na borda de baixo da tela. */
const mostrarParte = (page: Page, parte: number) =>
  desenho(page).evaluate((elemento, visivel) => {
    const { top, height } = elemento.getBoundingClientRect();
    scrollBy({ top: top + height * visivel - innerHeight, behavior: 'instant' });
  }, parte);

/** Leva a cena ao fim sem esperar os segundos dela. */
const terminar = (page: Page) =>
  cena(page).evaluate((elemento) =>
    elemento.getAnimations({ subtree: true }).forEach((animacao) => animacao.finish()),
  );

/** A opacidade da planta, do notebook e do celular do cartão que se constrói. */
const opacidades = (page: Page) =>
  page
    .locator('.medida-construido :is(.medida-planta, .medida-notebook, .medida-celular)')
    .evaluateAll((partes) => partes.map((parte) => getComputedStyle(parte).opacity));

for (const { caminho, textos } of PAGINAS) {
  test(`R-10: em ${caminho}, a cena toca uma vez ao aparecer e acaba em até 5 segundos`, async ({
    page,
  }) => {
    await abrirNaEspera(page, caminho);
    // As partes que acabam saem da lista: ela é lida na página, assim que a cena começa.
    const leitura = await cena(page).evaluateHandle((elemento) => {
      const fim = (animacao: Animation) => Number(animacao.effect?.getComputedTiming().endTime);
      const { promise, resolve } = Promise.withResolvers<{ relogio: number[]; partes: number[] }>();
      new MutationObserver((_, observador) => {
        if (elemento.getAttribute('data-cena') !== 'constroi') return;
        observador.disconnect();
        resolve({
          relogio: elemento.getAnimations().map(fim),
          partes: elemento.getAnimations({ subtree: true }).map(fim),
        });
      }).observe(elemento, { attributeFilter: ['data-cena'] });
      return { promise };
    });
    await mostrarParte(page, 1);
    const fins = await leitura.evaluate(({ promise }) => promise);
    expect(fins.relogio).toHaveLength(1);
    // As linhas, as duas cotas, os aparelhos, as partes do site, as falas e os motivos.
    expect(fins.partes.length).toBeGreaterThan(30);
    expect(Math.max(...fins.partes)).toBe(fins.relogio[0]);
    expect(Math.max(...fins.partes)).toBeLessThanOrEqual(5000);

    await terminar(page);
    await expect(cena(page)).not.toHaveAttribute('data-cena');
    expect(await opacidades(page)).toEqual(['1', '1', '1']);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(desenho(page)).not.toBeInViewport();
    await mostrarParte(page, 1);
    await expect(desenho(page)).toBeInViewport();
    await expect(cena(page)).not.toHaveAttribute('data-cena');
  });

  test(`R-10: em ${caminho}, "${textos.medida.repetir}" repete com clique e com teclado`, async ({
    page,
  }) => {
    await abrirNaEspera(page, caminho);
    const repetir = page.getByRole('button', { name: textos.medida.repetir });
    await repetir.click();
    await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
    await terminar(page);
    await expect(cena(page)).not.toHaveAttribute('data-cena');
    for (const tecla of ['Enter', 'Space']) {
      await repetir.press(tecla);
      await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
      await terminar(page);
      await expect(cena(page)).not.toHaveAttribute('data-cena');
    }
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`R-14: em ${caminho}, no tema ${colorScheme}, o axe não acusa a seção depois da cena`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await abrirNaEspera(page, caminho);
      await mostrarParte(page, 1);
      await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
      await terminar(page);
      await expect(cena(page)).not.toHaveAttribute('data-cena');
      expect(await violacoesDoAxe(page)).toEqual([]);
    });
  }

  for (const width of [320, 360, 768, 1280, 1920]) {
    test(`R-10: em ${caminho}, a ${width} px, nenhum texto é cortado nem coberto pelo bot`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 720 });
      // Com o movimento permitido: sem ele, "Ver de novo" some e não seria medido.
      await abrirNaEspera(page, caminho);
      await expect(page.locator('.medida-repetir')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const problemas = await page.locator('#medida').evaluate((secao) => {
        const textos = [...secao.querySelectorAll('h2, h3, p, .botao, .medida-repetir')];
        const bot = secao.querySelector('.bot')?.getBoundingClientRect();
        if (!bot || bot.width === 0) return ['não há bot'];
        return textos.flatMap((texto) => {
          const trecho = document.createRange();
          trecho.selectNodeContents(texto);
          const linhas = [...trecho.getClientRects()];
          const nome = texto.textContent;
          const coberto = linhas.some(
            ({ left, right, top, bottom }) =>
              left < bot.right && right > bot.left && top < bot.bottom && bottom > bot.top,
          );
          const caixa = (texto.closest('.medida-cartao, li') ?? secao).getBoundingClientRect();
          const fora = linhas.some(({ left, right }) => left < caixa.left || right > caixa.right);
          return [
            ...(coberto ? [`coberto: ${nome}`] : []),
            ...(fora ? [`fora do lugar: ${nome}`] : []),
          ];
        });
      });
      expect(problemas).toEqual([]);
    });
  }
}

// Um texto que ganha ou perde uma linha quando a Figtree chega empurra a página (R-15).
for (const { caminho } of PAGINAS) {
  test(`R-15: em ${caminho}, nenhum texto muda de altura quando a fonte chega`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(caminho);
    for (const width of [320, 330, 345, 360, 768, 1280]) {
      await page.setViewportSize({ width, height: 720 });
      const mudaram = await page.locator('#medida').evaluate(async (secao) => {
        const textos = [...secao.querySelectorAll('h2, h3, p')];
        const alturasCom = async (fonte: string) => {
          document.body.style.fontFamily = fonte;
          const pesos = [400, 500, 700, 800].map((peso) =>
            document.fonts.load(`${peso} 16px ${fonte}`),
          );
          await Promise.all(pesos);
          return textos.map((texto) => texto.getBoundingClientRect().height);
        };
        const reserva = await alturasCom('"Figtree reserva"');
        const figtree = await alturasCom('Figtree');
        return textos
          .filter((_, i) => Math.abs((reserva[i] ?? 0) - (figtree[i] ?? 0)) >= 3)
          .map((texto) => texto.textContent);
      });
      expect(mudaram, `a ${width} px`).toEqual([]);
    }
  });
}

for (const parte of [0.03, 0.15]) {
  test(`R-10: parar a rolagem com ${parte * 100}% do desenho à vista nunca o deixa vazio`, async ({
    page,
  }) => {
    await abrirNaEspera(page);
    await mostrarParte(page, parte);
    await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
  });
}

test('R-10: numa tela baixa, em que o cartão não cabe, a cena também começa', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 240 });
  await abrirNaEspera(page);
  await mostrarParte(page, 0.3);
  await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
});

for (const { caminho, textos } of PAGINAS) {
  test(`R-10: em ${caminho}, no celular, "${textos.medida.repetir}" traz o desenho inteiro à tela`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await abrirNaEspera(page, caminho);
    const repetir = page.getByRole('button', { name: textos.medida.repetir });
    await repetir.evaluate((botao) => botao.scrollIntoView({ block: 'center' }));
    await expect(desenho(page)).not.toBeInViewport();
    await repetir.click();
    await expect(desenho(page)).toBeInViewport({ ratio: 0.99 });
    await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
    // O botão continua à vista, para repetir outra vez.
    await expect(repetir).toBeInViewport({ ratio: 0.99 });

    await repetir.press('Enter');
    await expect(repetir).toBeFocused();
    await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
  });
}

test('R-10: com o desenho inteiro na tela, "Ver de novo" não rola a página', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await abrirNaEspera(page);
  const repetir = page.locator('.medida-repetir');
  await repetir.evaluate((botao) => botao.scrollIntoView({ block: 'end' }));
  await expect(desenho(page)).toBeInViewport({ ratio: 1 });
  // O Playwright também rola até o botão, e no WebKit isso anda 1 px. Aqui, ele rola antes da medida.
  await repetir.hover();
  const antes = await page.evaluate(() => scrollY);
  await repetir.click();
  await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
  expect(await page.evaluate(() => scrollY)).toBe(antes);
});

test('R-10: "Ver de novo" no meio da cena recomeça do início', async ({ page }) => {
  await abrirNaEspera(page);
  await mostrarParte(page, 1);
  await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
  // O clique vem no mesmo passo: a cena não anda nem acaba entre uma coisa e outra.
  const depois = await cena(page).evaluate((elemento) => {
    const partes = () => elemento.getAnimations({ subtree: true });
    partes().forEach((animacao) => (animacao.currentTime = 3000));
    elemento.querySelector<HTMLElement>('.medida-repetir')?.click();
    return {
      cena: elemento.getAttribute('data-cena'),
      relogios: elemento.getAnimations().length,
      maisAdiantada: Math.max(...partes().map(({ currentTime }) => Number(currentTime))),
    };
  });
  expect(depois).toMatchObject({ cena: 'constroi', relogios: 1 });
  expect(depois.maisAdiantada).toBeLessThan(1000);
  await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
});

// O notebook escolhe quanto detalhe mostra pela largura do desenho inteiro, com o celular e a planta: só
// pela dele, a cafeteria perdia o menu e um dos produtos.
for (const { width, height, pronto, construido } of [
  { width: 360, height: 740, pronto: 560, construido: 560 },
  { width: 768, height: 1024, pronto: 900, construido: 900 },
  { width: 1280, height: 720, pronto: 560, construido: 900 },
  { width: 1920, height: 1080, pronto: 900, construido: 1091 },
])
  test(`R-10: a ${width} px, cada notebook mostra o detalhe do desenho aprovado`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const larguras = page
      .locator('.medida .tela-de-notebook')
      .evaluateAll((telas) => telas.map(({ clientWidth }) => clientWidth));
    expect(await larguras).toEqual([pronto, construido]);
  });

test('R-10: no papel, mesmo na espera, os motivos se leem, e a marca some com os aparelhos', async ({
  page,
}) => {
  await abrirNaEspera(page);
  await expect(page.locator('.medida-marca')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  // O primeiro ícone tem a cor do cartão que se constrói.
  const cobalto = await page
    .locator('.medida-construido')
    .evaluate((cartao) => getComputedStyle(cartao).backgroundColor);
  await expect(page.locator('.medida-motivos svg').first()).toHaveCSS('background-color', cobalto);
  await expect(page.locator('.medida-marca')).toBeHidden();
  await expect(desenho(page)).toBeHidden();
  await expect(page.locator('.medida-motivos')).toBeVisible();
});

test('R-10: quando o último motivo ganha cor, o bot pula, e a cena acaba sozinha', async ({
  page,
}) => {
  await abrirNaEspera(page);
  await mostrarParte(page, 1);
  await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
  // Quase no fim: o que falta corre no tempo de verdade. Cada altura do bot fica anotada: o pulo é
  // curto, e quem só olha de vez em quando pode não o ver.
  await cena(page).evaluate((elemento) => {
    const bot = elemento.querySelector<HTMLElement>('.bot');
    if (!bot) throw new Error('não há bot em Sob medida');
    const anotar = new MutationObserver(() => {
      if (Number(bot.style.getPropertyValue('--altura')) > 0) elemento.dataset.pulou = 'sim';
    });
    anotar.observe(bot, { attributeFilter: ['style'] });
    elemento.getAnimations({ subtree: true }).forEach((animacao) => {
      animacao.currentTime = 3800;
      animacao.play();
    });
  });
  await expect(cena(page)).toHaveAttribute('data-pulou');
  await expect(cena(page)).not.toHaveAttribute('data-cena');
});

test('R-10: na espera, a planta, o notebook e o celular ainda não aparecem', async ({ page }) => {
  await abrirNaEspera(page);
  expect(await opacidades(page)).toEqual(['0', '0', '0']);
});

test('R-14: reduzir o movimento na espera ou no meio da cena mostra o desenho final', async ({
  page,
}) => {
  await abrirNaEspera(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await opacidades(page)).toEqual(['1', '1', '1']);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mostrarParte(page, 1);
  await expect(cena(page)).toHaveAttribute('data-cena', 'constroi');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(cena(page)).not.toHaveAttribute('data-cena');
  expect(await opacidades(page)).toEqual(['1', '1', '1']);
});

test('R-10: com movimento reduzido, tudo aparece pronto e "Ver de novo" some', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await desenho(page).scrollIntoViewIfNeeded();
  await expect(desenho(page)).toBeInViewport();
  expect(await opacidades(page)).toEqual(['1', '1', '1']);
  await expect(page.locator('.medida-marca')).toBeVisible();
  await expect(page.locator('.medida-repetir')).toBeHidden();
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-10: tudo aparece pronto, e "Ver de novo" some', async ({ page }) => {
    await page.goto('/');
    expect(await opacidades(page)).toEqual(['1', '1', '1']);
    await expect(page.locator('#medida').getByRole('heading', { level: 3 })).toHaveCount(5);
    await expect(page.locator('.medida-marca')).toBeVisible();
    await expect(page.locator('.medida-repetir')).toBeHidden();
  });
});
