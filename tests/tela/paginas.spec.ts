import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

/** As regras que o axe quebrou, nas da WCAG 2.2 AA. */
async function violacoesDoAxe(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
}

test('R-15: abre em português', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('R-15: abre em inglês', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('R-14: o axe não acusa nada em português', async ({ page }) => {
  await page.goto('/');
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test('R-14: o axe não acusa nada em inglês', async ({ page }) => {
  await page.goto('/en/');
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test('R-14: o axe não acusa nada com o menu aberto, nas duas línguas', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (const caminho of ['/', '/en/']) {
    await page.goto(caminho);
    await botaoDoMenu(page).click();
    await expect(page.getByRole('banner').locator('a[hreflang]:visible')).toHaveCount(1);
    expect(await violacoesDoAxe(page)).toEqual([]);
  }
});

test('R-14: o axe acusa um erro posto de propósito em português', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.body.append(document.createElement('button')));
  expect(await violacoesDoAxe(page)).toEqual([expect.stringContaining('button-name')]);
});

test('R-14: o axe acusa um erro posto de propósito em inglês', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => document.body.append(document.createElement('button')));
  expect(await violacoesDoAxe(page)).toEqual([expect.stringContaining('button-name')]);
});

test('/en sem a barra leva à página em inglês', async ({ page }) => {
  const resposta = await page.goto('/en');
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveURL('/en/');
});

test('R-16: um endereço errado responde 404', async ({ request }) => {
  expect((await request.get('/nao-existe')).status()).toBe(404);
});
