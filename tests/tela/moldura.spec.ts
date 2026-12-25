// O cabeçalho, o rodapé, o "Ir para o conteúdo" e a fonte, nas duas línguas.
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './apoio/tela';

/** Segue cada link da lista e diz a que título ele levou e se o título está na tela. */
async function seguirLinks(page: Page, lista: Locator): Promise<string[]> {
  const destinos: string[] = [];
  for (const link of await lista.getByRole('link').all()) {
    await link.click();
    const titulo = page.locator(':target').getByRole('heading', { level: 2 });
    await expect(titulo).toBeInViewport({ ratio: 1 });
    destinos.push(`${await link.textContent()} → ${await titulo.textContent()}`);
  }
  return destinos;
}

const EM_PORTUGUES = [
  'Serviços → Serviços',
  'Como funciona → Como funciona',
  'Sob medida → Sob medida',
  'Quem faz → Quem faz',
  'Dúvidas → Dúvidas',
];
const EM_INGLES = [
  'Services → Services',
  'How it works → How it works',
  'Custom built → Custom built',
  "Who's behind it → Who's behind it",
  'Questions → Questions',
];

test('R-04: cada link do menu leva à seção certa, em português', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Seções', exact: true });
  expect(await seguirLinks(page, menu)).toEqual(EM_PORTUGUES);
});

test('R-04: cada link do menu leva à seção certa, em inglês', async ({ page }) => {
  await page.goto('/en/');
  const menu = page.getByRole('navigation', { name: 'Sections', exact: true });
  expect(await seguirLinks(page, menu)).toEqual(EM_INGLES);
});

test('R-04: cada link do rodapé leva à seção certa, em português', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Seções do site' });
  expect(await seguirLinks(page, menu)).toEqual(EM_PORTUGUES);
});

test('R-04: cada link do rodapé leva à seção certa, em inglês', async ({ page }) => {
  await page.goto('/en/');
  const menu = page.getByRole('navigation', { name: 'Site sections' });
  expect(await seguirLinks(page, menu)).toEqual(EM_INGLES);
});

const rolagem = (page: Page) => page.evaluate(() => scrollY);

/** Vai ao rodapé, clica no logo e espera a página voltar ao começo. */
async function voltarPeloLogo(page: Page, logo: string) {
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  expect(await rolagem(page)).toBeGreaterThan(0);
  await page.getByRole('link', { name: logo }).click();
  await expect.poll(() => rolagem(page)).toBe(0);
}

test('R-04: o logo do rodapé volta ao início, em português', async ({ page }) => {
  await page.goto('/');
  await voltarPeloLogo(page, 'Ivy Gabriel, voltar ao início');
});

test('R-04: o logo do rodapé volta ao início, em inglês', async ({ page }) => {
  await page.goto('/en/');
  await voltarPeloLogo(page, 'Ivy Gabriel, back to top');
});

test('R-04: o logo do cabeçalho leva ao início, nas duas línguas', async ({ page }) => {
  await page.goto('/#duvidas');
  await page.getByRole('link', { name: 'Ivy Gabriel, início' }).click();
  await expect.poll(() => rolagem(page)).toBe(0);
  await page.goto('/en/#duvidas');
  await page.getByRole('link', { name: 'Ivy Gabriel, home' }).click();
  await expect.poll(() => rolagem(page)).toBe(0);
});

// No Mac, o Safari só leva o Tab aos links com a tecla Option.
// https://support.apple.com/guide/safari/cpsh003/mac
const tab = (motor: string) =>
  motor === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

test('R-04: "Ir para o conteúdo" é o primeiro do teclado e leva o foco', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  await page.keyboard.press(tab(browserName));
  const pular = page.getByRole('link', { name: 'Ir para o conteúdo' });
  await expect(pular).toBeFocused();
  await expect(pular).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('R-04: "Skip to content" é o primeiro do teclado e leva o foco', async ({
  page,
  browserName,
}) => {
  await page.goto('/en/');
  await page.keyboard.press(tab(browserName));
  const pular = page.getByRole('link', { name: 'Skip to content' });
  await expect(pular).toBeFocused();
  await expect(pular).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

/** O que passa da borda da tela em cada largura. O body corta a sobra: a rolagem não a mostra. */
async function sobras(page: Page): Promise<string[]> {
  const achadas: string[] = [];
  for (const width of [320, 360, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    achadas.push(
      ...(await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((elemento) => {
            const { left, right } = elemento.getBoundingClientRect();
            return left < 0 || right > document.documentElement.clientWidth + 0.5;
          })
          .map((elemento) => `${innerWidth} px: ${elemento.outerHTML.slice(0, 80)}`),
      )),
    );
  }
  return achadas;
}

test('R-15: nada passa da borda de 320 a 1920 px, em português', async ({ page }) => {
  await page.goto('/');
  expect(await sobras(page)).toEqual([]);
});

test('R-15: nada passa da borda de 320 a 1920 px, em inglês', async ({ page }) => {
  await page.goto('/en/');
  expect(await sobras(page)).toEqual([]);
});

/** A altura em que cada título, texto e link começa. */
const alturas = (page: Page) =>
  page
    .locator('h1, h2, p, a')
    .evaluateAll((elementos) =>
      elementos.map((elemento) => Math.round(elemento.getBoundingClientRect().top)),
    );

/** Mede com a fonte presa no servidor e depois com ela na tela. */
async function trocarFonte(page: Page, caminho: string) {
  let soltar = () => {};
  const presa = new Promise<void>((pronto) => (soltar = pronto));
  await page.route('**/figtree.woff2', async (rota) => {
    await presa;
    await rota.continue();
  });
  await page.goto(caminho, { waitUntil: 'commit' });
  await page.getByRole('contentinfo').waitFor();
  const antes = await alturas(page);
  soltar();
  await page.waitForFunction(() =>
    [...document.fonts].some(({ family, status }) => family === 'Figtree' && status === 'loaded'),
  );
  return { antes, depois: await alturas(page) };
}

test('R-15: a chegada da fonte não empurra a página em português', async ({ page }) => {
  const { antes, depois } = await trocarFonte(page, '/');
  expect(depois).toEqual(antes);
});

test('R-15: a chegada da fonte não empurra a página em inglês', async ({ page }) => {
  const { antes, depois } = await trocarFonte(page, '/en/');
  expect(depois).toEqual(antes);
});
