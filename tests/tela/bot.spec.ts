// O bot no navegador (R-06), numa página de teste que não vai para o visitante.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/bancada';

test('R-06: a página de teste não sai no site', async ({ request }) => {
  expect((await request.get('/bancada/')).status()).toBe(404);
  const comBancada = readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => join(item.parentPath, item.name))
    .filter((arquivo) => /bancada/i.test(arquivo + readFileSync(arquivo, 'latin1')));
  expect(comBancada).toEqual([]);
});

test('R-06: a página de teste tem os cabeçalhos do site', async ({ page, abrirBancada }) => {
  const doSite = (await page.goto('/'))?.headers()['content-security-policy'];
  const daBancada = page.waitForResponse('/bancada/');
  await abrirBancada();
  expect(doSite).toBeTruthy();
  expect((await daBancada).headers()['content-security-policy']).toBe(doSite);
});

test('R-06, R-14: o bot não recebe foco, não é anunciado, e o axe não acusa nada', async ({
  page,
  abrirBancada,
}) => {
  await abrirBancada();
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - main:
      - heading "Bancada do bot" [level=1]
  `);
  await expect(page.locator('.bot :focus, .bot[tabindex], .bot [tabindex]')).toHaveCount(0);
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-06: o bot aparece parado, com os pés no chão da cena', async ({ page, abrirBancada }) => {
    await abrirBancada();
    const cena = await page.locator('.bancada-cena').boundingBox();
    const bot = await page.locator('.bot-laranja svg').boundingBox();
    expect(bot).toEqual({
      x: (cena?.x ?? 0) + 30,
      y: (cena?.y ?? 0) + 100,
      width: 100,
      height: 100,
    });
    await expect(page.locator('.bot-laranja circle')).toHaveCSS('fill', 'rgb(242, 74, 29)');
    await expect(page.locator('.bot-laranja path').first()).toHaveCSS('fill', 'rgb(27, 22, 19)');
    await expect(page.locator('.bot-laranja path')).toHaveCount(2);
    await expect(page.locator('.bot-cobalto path').last()).toHaveCSS('fill', 'rgb(255, 255, 255)');
  });
});
