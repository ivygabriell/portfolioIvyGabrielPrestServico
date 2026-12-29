// As onze frases de Serviços no navegador, nas duas línguas (R-08, com R-05, R-06, R-14 e R-21).
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/tela';

const frases = (page: Page) => page.locator('#servicos h3 button');

/** Espera o React ligar a página: antes disso, o clique não abre nada. */
const esperarReact = (page: Page) =>
  page.waitForFunction(() =>
    Object.keys(document.body).some((chave) => chave.startsWith('__react')),
  );

/** Abre a frase e guarda, a cada quadro até a troca acabar, a distância dela ao alto da tela. */
const alturasNaTroca = (page: Page, qual: number) =>
  frases(page)
    .nth(qual)
    .evaluate(async (botao: HTMLButtonElement) => {
      const alturas: number[] = [];
      const inicio = performance.now();
      botao.click();
      while (performance.now() - inicio < 900) {
        await new Promise((pronto) => requestAnimationFrame(pronto));
        alturas.push(Math.round(botao.getBoundingClientRect().top));
      }
      return alturas;
    });

/**
 * Abre as onze, uma por uma, e diz o que ficou fora do lugar: a altura que mudou, o texto cortado, o
 * que o bot cobre e a frase fora da tela. Sem movimento, a tela já está no fim quando o clique volta.
 */
const defeitos = (page: Page) =>
  page.locator('#servicos').evaluate(async (secao) => {
    const achados: string[] = [];
    const alturas = new Set<number>();
    const bot = secao.querySelector('.bot svg');
    if (!bot) throw new Error('não há bot em Serviços');
    for (const botao of secao.querySelectorAll<HTMLButtonElement>('h3 button')) {
      botao.scrollIntoView({ block: 'nearest' });
      botao.click();
      // O React só mostra a mudança depois do clique.
      await new Promise((pronto) => setTimeout(pronto));
      const onde = `${innerWidth} px, aberta ${botao.textContent}`;
      alturas.add(Math.round(secao.getBoundingClientRect().height));
      const { top: alto, bottom: baixo } = botao.getBoundingClientRect();
      if (alto < 0 || baixo > innerHeight) achados.push(`${onde}: a frase saiu da tela`);
      const painel = botao.closest('li')?.querySelector('.servicos-painel');
      if (!painel) throw new Error('a frase não tem painel');
      if (painel.scrollHeight > painel.clientHeight || painel.scrollWidth > painel.clientWidth)
        achados.push(`${onde}: o serviço não cabe`);
      const doBot = bot.getBoundingClientRect();
      const pes = secao.querySelector('.servicos-aberto h3')?.getBoundingClientRect().top ?? 0;
      if (Math.abs(doBot.bottom - pes) > 4) achados.push(`${onde}: o bot não pisa na frase`);
      for (const parte of secao.querySelectorAll('h2, p, h3 button, .servicos-acoes button')) {
        if (!parte.checkVisibility({ visibilityProperty: true })) continue;
        const texto = document.createRange();
        texto.selectNodeContents(parte);
        const caixa = parte.getBoundingClientRect();
        const letras = texto.getBoundingClientRect();
        if (letras.right > caixa.right + 1 || letras.right > innerWidth || letras.left < 0)
          achados.push(`${onde}: cortado ${parte.textContent}`);
        const cobre = (parte.matches('button') ? [caixa] : [...texto.getClientRects()]).some(
          ({ left, right, top, bottom }) =>
            left < doBot.right && right > doBot.left && top < doBot.bottom && bottom > doBot.top,
        );
        if (cobre) achados.push(`${onde}: o bot cobre ${parte.textContent}`);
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
const fluxos = (page: Page) => page.locator('.servicos-cena-auto');
/** Quanto cada fluxo já andou, em milissegundos. */
const tempos = (page: Page) =>
  fluxos(page).evaluate((cena) =>
    cena
      .getAnimations({ subtree: true })
      .filter((animacao) => (animacao as CSSAnimation).animationName === 'tela-auto-anda')
      .map(({ currentTime, playState }) => ({ playState, tempo: Number(currentTime) })),
  );

for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  test.describe(`Serviços, em ${caminho}`, () => {
    for (const [onde, distancia] of [
      ['no alto', 90],
      ['no meio', 300],
    ] as const) {
      test(`R-08: a frase escolhida ${onde} da tela continua nela durante a troca inteira`, async ({
        page,
      }) => {
        await page.goto(caminho);
        await esperarReact(page);
        const ultima = frases(page).last();
        await expect(ultima).toHaveText(textos.servicos.itens[10].frase);
        await ultima.evaluate(
          (botao, ate) => scrollBy({ top: botao.getBoundingClientRect().top - ate }),
          distancia,
        );
        await page.evaluate(() => new Promise((pronto) => setTimeout(pronto, 700)));
        const alturas = await alturasNaTroca(page, 10);
        // Ela só sobe, até deixar lugar para o bot, e não volta a descer.
        expect(Math.min(...alturas), `${alturas}`).toBeGreaterThanOrEqual(0);
        expect(Math.max(...alturas), `${alturas}`).toBeLessThanOrEqual(distancia + 2);
        expect(alturas.at(-1), `${alturas}`).toBeGreaterThanOrEqual(68);
        expect(alturas.at(-1), `${alturas}`).toBeLessThanOrEqual(Math.max(72, distancia));
      });
    }

    test('R-08: pelo teclado, Enter e espaço abrem uma frase e fecham a anterior', async ({
      page,
    }) => {
      const { itens } = textos.servicos;
      const aberta = page.locator('#servicos [aria-expanded="true"]');
      const resumo = page.locator('.servicos-resumo').filter({ visible: true });
      await page.goto(caminho);
      await esperarReact(page);
      await frases(page).nth(1).press('Enter');
      await expect(aberta).toHaveText([itens[1].frase]);
      await expect(resumo).toHaveText([itens[1].resumo]);
      await frases(page).nth(2).press('Space');
      await expect(aberta).toHaveText([itens[2].frase]);
      await expect(resumo).toHaveText([itens[2].resumo]);
      await expect(frases(page).nth(2)).toBeFocused();
    });

    test('R-08, R-06, R-15: de 320 a 1920 px, a altura não muda, e nada é cortado nem coberto', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarReact(page);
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
      await esperarReact(page);
      await page.evaluate((regra) => document.styleSheets[0]?.insertRule(regra), ESPACADO);
      const achados: string[] = [];
      for (const width of [320, 900, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        achados.push(...(await defeitos(page)));
      }
      expect(achados).toEqual([]);
    });

    test('R-14: o axe não acusa nada com cada cor aberta, nos dois temas', async ({ page }) => {
      await page.goto(caminho);
      await esperarReact(page);
      for (const [i, colorScheme] of [
        [1, 'light'],
        [2, 'dark'],
        [3, 'light'],
        [4, 'dark'],
        [10, 'light'],
      ] as const) {
        await page.emulateMedia({ colorScheme });
        await frases(page).nth(i).click();
        await expect(frases(page).nth(i)).toHaveAttribute('aria-expanded', 'true');
        expect(await violacoesDoAxe(page), `frase ${i + 1}`).toEqual([]);
      }
    });
  });
}

test('R-08: os quatro fluxos andam à vista, e o botão os para onde estão e os retoma', async ({
  page,
}) => {
  await page.goto('/');
  await esperarReact(page);
  await fluxos(page).scrollIntoViewIfNeeded();
  await expect
    .poll(async () => (await tempos(page)).map(({ playState }) => playState))
    .toEqual(Array(4).fill('running'));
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

test('R-08: com movimento reduzido, os fluxos aparecem completos, sem o botão', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await esperarReact(page);
  await fluxos(page).scrollIntoViewIfNeeded();
  await expect(page.locator('.servicos-pausa')).toBeHidden();
  expect(await tempos(page)).toEqual([]);
});

test('R-14: reduzir o movimento com os fluxos andando os deixa completos', async ({ page }) => {
  await page.goto('/');
  await esperarReact(page);
  await fluxos(page).scrollIntoViewIfNeeded();
  await expect(fluxos(page)).toHaveClass(/fluxos-andando/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => tempos(page)).toEqual([]);
  await expect(page.locator('.servicos-pausa')).toBeHidden();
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
  // O navegador calcula a página sem estilo antes de ele chegar.
  let soltar = () => {};
  const preso = new Promise<void>((pronto) => (soltar = pronto));
  await page.route('**/*.css', async (rota) => {
    await preso;
    await rota.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('#servicos').waitFor({ state: 'attached' });
  await page.locator('#servicos').evaluate((secao) => secao.getBoundingClientRect().height);
  soltar();
  await expect(page.locator('.servicos-lista')).toHaveCSS('display', 'grid');
  await page.waitForLoadState();
  await esperarReact(page);
  expect(await medidas()).toEqual([]);
  // E a escolha, sim, abre aos poucos.
  await frases(page).nth(1).click();
  await expect.poll(medidas).toContain('grid-template-rows');
});

test('R-08: recarregar no meio da seção deixa a pessoa onde estava', async ({ page }) => {
  await page.goto('/');
  await esperarReact(page);
  await frases(page)
    .nth(8)
    .evaluate((botao) => botao.scrollIntoView({ block: 'center' }));
  const antes = await page.evaluate(() => Math.round(scrollY));
  await page.reload();
  await esperarReact(page);
  await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(antes);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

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
