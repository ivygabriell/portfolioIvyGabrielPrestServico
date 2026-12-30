import { expect, test } from './apoio/tela';
test.use({ interage: false });
test('sonda: a abertura sai sozinha quando o WebKit volta a desenhar', async ({ page }) => {
  await page.addInitScript(() => {
    const v = { quadros: 0, primeiro: -1, saiu: -1 };
    Object.assign(window, { v });
    const olhar = () => {
      v.quadros++;
      if (v.primeiro < 0) v.primeiro = performance.now();
      requestAnimationFrame(olhar);
    };
    requestAnimationFrame(olhar);
    addEventListener('fim-da-abertura', () => (v.saiu = performance.now()));
  });
  await page.goto('/en/');
  await new Promise((r) => setTimeout(r, 5000));
  const ler = () =>
    page.evaluate(() => JSON.stringify({ ...(window as any).v, agora: performance.now(), coberta: 'abertura' in document.documentElement.dataset }));
  console.log('SEM PEDIR', await ler());
  await page.waitForFunction(() => (window as any).v.quadros > 2);
  await page.waitForFunction(() => !('abertura' in document.documentElement.dataset), null, { timeout: 4000 });
  console.log('DEPOIS', await ler());
  await expect(page.locator('.abertura')).toBeHidden();
});
