// O bot no navegador (R-06), numa página de teste que não vai para o visitante.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { violacoesDoAxe } from './apoio/axe';
import { expect, test } from './apoio/bancada';

/** O Firefox devolve a medida com um resto de 0,000004 px. */
const decimos = (medida: number) => Math.round(medida * 10) / 10;

async function caixa(page: Page, seletor: string) {
  const medida = await page.locator(seletor).first().boundingBox();
  if (!medida) throw new Error(`não há ${seletor} na tela`);
  const { x, y, width, height } = medida;
  return { x: decimos(x), y: decimos(y), width: decimos(width), height: decimos(height) };
}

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
    const cena = await caixa(page, '.bancada-cena');
    expect(await caixa(page, '.bot-laranja svg')).toEqual({
      x: decimos(cena.x + 30),
      y: decimos(cena.y + 100),
      width: 100,
      height: 100,
    });
    await expect(page.locator('.bot-laranja circle')).toHaveCSS('fill', 'rgb(242, 74, 29)');
    await expect(page.locator('.bot-laranja path').first()).toHaveCSS('fill', 'rgb(27, 22, 19)');
    await expect(page.locator('.bot-laranja path')).toHaveCount(2);
    await expect(page.locator('.bot-cobalto path').last()).toHaveCSS('fill', 'rgb(255, 255, 255)');
  });
});

/** Quantos quadros a página pede enquanto o relógio dela anda um segundo. */
async function quadrosEmUmSegundo(page: Page) {
  await page.evaluate(() => {
    const original = window.requestAnimationFrame.bind(window);
    const contagem = { pedidos: 0 };
    const requestAnimationFrame = (quadro: FrameRequestCallback) => {
      contagem.pedidos += 1;
      return original(quadro);
    };
    Object.assign(window, { contagem, original, requestAnimationFrame });
  });
  await page.clock.runFor(1000);
  return page.evaluate(() => {
    const { contagem, original } = window as unknown as {
      contagem: { pedidos: number };
      original: typeof requestAnimationFrame;
    };
    window.requestAnimationFrame = original;
    return contagem.pedidos;
  });
}
test.describe('com o relógio da página parado', () => {
  test.beforeEach(async ({ page, abrirBancada }) => {
    await page.clock.install();
    await abrirBancada();
    // Pede um quadro de verdade: sem ele, um WebKit que acabou de abrir pode não avisar o observador.
    await expect(page.locator('.bot-laranja')).toBeInViewport();
    await page.clock.pauseAt(Date.now() + 60_000);
    // Espera o observador avisar que a cena está na tela, e depois o bot parar.
    await expect
      .poll(async () => {
        await page.keyboard.press('Shift');
        await page.clock.runFor(50);
        return page.locator('.bot-laranja').getAttribute('style');
      })
      .toContain('--altura');
    await page.clock.runFor(6000);
  });

  test('R-06: o bot tocado estica, sobe, cai no mesmo lugar e para', async ({ page }) => {
    const antes = await caixa(page, '.bot-laranja svg');
    await page.locator('.bot-laranja').click();
    await page.clock.runFor(64);
    const subindo = await caixa(page, '.bot-laranja svg');
    expect(subindo.height).toBeGreaterThan(105);
    expect(subindo.width).toBeLessThan(97);
    await page.clock.runFor(186);
    const noAlto = await caixa(page, '.bot-laranja svg');
    expect(antes.y - noAlto.y).toBeGreaterThan(45);
    await page.clock.runFor(6000);
    expect(await caixa(page, '.bot-laranja svg')).toEqual(antes);
    expect(await quadrosEmUmSegundo(page)).toBe(0);
  });

  test('R-06: os olhos seguem o ponteiro', async ({ page }) => {
    const parado = await caixa(page, '.bot-laranja path');
    const { x, y } = await caixa(page, '.bot-laranja svg');
    await page.mouse.move(x + 270, y + 250);
    await page.clock.runFor(1500);
    const olhando = await caixa(page, '.bot-laranja path');
    expect(olhando.x).toBeGreaterThan(parado.x + 5);
    expect(olhando.y).toBeGreaterThan(parado.y + 5);
  });

  test('R-06: com a cena fora da tela, nenhum quadro é pedido', async ({ page }) => {
    await page.keyboard.press('Shift');
    expect(await quadrosEmUmSegundo(page)).toBeGreaterThan(30);
    await page.evaluate(() => scrollTo(0, 2500));
    await expect(page.locator('.bancada-cena')).not.toBeInViewport();
    // O aviso do observador vem do navegador, e não do relógio parado.
    await expect.poll(() => quadrosEmUmSegundo(page)).toBe(0);
    await page.keyboard.press('Shift');
    expect(await quadrosEmUmSegundo(page)).toBe(0);
  });

  test('R-14: com movimento reduzido, também ligado depois, o bot fica parado', async ({
    page,
  }) => {
    const antes = await caixa(page, '.bot-laranja svg');
    await page.locator('.bot-laranja').click();
    await page.clock.runFor(250);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => caixa(page, '.bot-laranja svg')).toEqual(antes);
    await page.locator('.bot-laranja').click();
    expect(await quadrosEmUmSegundo(page)).toBe(0);
    expect(await caixa(page, '.bot-laranja svg')).toEqual(antes);
    await expect(page.locator('.bot-laranja circle')).toHaveCSS('transition-duration', '0s');
  });

  test.describe('no celular, com toque', () => {
    test.use({ hasTouch: true });

    test('R-06: o toque também faz pular', async ({ page }) => {
      const antes = await caixa(page, '.bot-laranja svg');
      await page.locator('.bot-laranja').tap();
      await page.clock.runFor(250);
      expect(antes.y - (await caixa(page, '.bot-laranja svg')).y).toBeGreaterThan(45);
    });
  });
});
