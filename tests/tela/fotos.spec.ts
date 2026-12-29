// As fotos no navegador (R-07, R-11), com as silhuetas do mesmo tamanho no lugar delas.
import type { Page } from '@playwright/test';
import { expect, test } from './apoio/com-fotos';

const DO_TOPO = 'Foto de Ivy Gabriel de perfil';
const DE_FRENTE = 'Foto de Ivy Gabriel';

/** Cada arquivo de foto que a página pediu, na ordem. */
function anotarPedidos(page: Page) {
  const pedidos: string[] = [];
  page.on('request', (pedido) => {
    const { pathname } = new URL(pedido.url());
    if (pathname.endsWith('.webp')) pedidos.push(pathname);
  });
  return pedidos;
}

const carregada = (page: Page, alt: string) =>
  expect
    .poll(() =>
      page
        .getByAltText(alt, { exact: true })
        .evaluate((imagem: HTMLImageElement) => imagem.complete && imagem.naturalWidth > 0),
    )
    .toBe(true);

test('R-07: a foto do topo não desloca o resto ao carregar', async ({ page }) => {
  let soltar = () => {};
  const solta = new Promise<void>((pronto) => {
    soltar = pronto;
  });
  await page.route('**/foto-topo-*.webp', async (rota) => {
    await solta;
    await rota.continue();
  });
  await page.goto('/fotos/', { waitUntil: 'domcontentloaded' });
  const foto = page.getByAltText(DO_TOPO, { exact: true });
  const texto = page.getByText('Depois da foto do topo.');
  const antes = [await foto.boundingBox(), await texto.boundingBox()];
  // O lugar já tem a proporção da foto: não é um vazio que por acaso não mudou.
  expect((antes[0]?.height ?? 0) / (antes[0]?.width ?? 1)).toBeCloseTo(964 / 839, 2);
  soltar();
  await carregada(page, DO_TOPO);
  expect([await foto.boundingBox(), await texto.boundingBox()]).toEqual(antes);
});

test('R-07: numa tela comum, só a menor foto do topo é baixada, uma vez', async ({ page }) => {
  const pedidos = anotarPedidos(page);
  await page.goto('/fotos/');
  await carregada(page, DO_TOPO);
  expect(pedidos).toEqual(['/foto-topo-480.webp']);
});

test.describe('numa tela de alta densidade', () => {
  test.use({ deviceScaleFactor: 3 });
  test('R-07: só a maior foto do topo é baixada, uma vez', async ({ page }) => {
    const pedidos = anotarPedidos(page);
    await page.goto('/fotos/');
    await carregada(page, DO_TOPO);
    expect(pedidos).toEqual(['/foto-topo-839.webp']);
  });
});

/** A distância entre o título, que não se move, e o parágrafo depois da foto de frente. */
const ateOParagrafo = (page: Page) =>
  page.evaluate(() => {
    const alto = (elemento?: Element | null) => elemento?.getBoundingClientRect().top ?? NaN;
    return alto(document.querySelector('main > p:last-child')) - alto(document.querySelector('h1'));
  });

test('R-11: a foto de frente só é pedida perto da tela e não desloca o resto', async ({ page }) => {
  const pedidos = anotarPedidos(page);
  await page.goto('/fotos/');
  const foto = page.getByAltText(DE_FRENTE, { exact: true });
  const antes = await foto.boundingBox();
  const paragrafoAntes = await ateOParagrafo(page);
  expect((antes?.height ?? 0) / (antes?.width ?? 1)).toBeCloseTo(652 / 756, 2);
  expect(pedidos).not.toContain('/foto-756.webp');
  await foto.scrollIntoViewIfNeeded();
  await carregada(page, DE_FRENTE);
  expect(pedidos).toContain('/foto-756.webp');
  const depois = await foto.boundingBox();
  // O Firefox devolve a mesma medida com um resto de arredondamento, menor que 0,001 px.
  expect(depois?.width).toBeCloseTo(antes?.width ?? 0, 2);
  expect(depois?.height).toBeCloseTo(antes?.height ?? 0, 2);
  expect(await ateOParagrafo(page)).toBeCloseTo(paragrafoAntes, 1);
});
