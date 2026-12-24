// Violações de propósito: provam, em cada motor, que a guarda de apoio/tela.ts acusa.
import { expect, test } from './apoio/tela';

test('acusa um script em linha, que a CSP bloqueia', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'document.title = "invadido"';
    document.body.append(script);
  });
  await expect(page).not.toHaveTitle('invadido');
  expect(await guarda.recolher()).toContainEqual(expect.stringContaining('CSP: script-src'));
});

test('acusa um erro no console', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => console.error('de propósito'));
  expect(await guarda.recolher()).toEqual(['console: de propósito']);
});

test('acusa um erro que a página não tratou', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error('de propósito');
    }, 0);
  });
  expect(await guarda.recolher()).toContainEqual(expect.stringMatching(/^erro da página/));
});

test('acusa um cookie', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.cookie = 'proposito=1';
  });
  expect(await guarda.recolher()).toEqual(['cookie: proposito']);
});

test('acusa o armazenamento no navegador', async ({ page, guarda, baseURL }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('proposito', '1'));
  expect(await guarda.recolher()).toEqual([`armazenamento: ${baseURL}`]);
  await page.evaluate(() => localStorage.clear());
});

// O Playwright responde no lugar do outro domínio: o teste não sai para a rede.
test('acusa uma requisição a outro domínio', async ({ page, guarda }) => {
  await page.route('http://outro-dominio.test/', (rota) => rota.fulfill({ body: 'fora' }));
  await page.goto('http://outro-dominio.test/');
  expect(await guarda.recolher()).toContain('outro domínio: http://outro-dominio.test/');
});
