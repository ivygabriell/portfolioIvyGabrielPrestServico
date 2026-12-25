// R-15: os cabeçalhos que chegam ao navegador. A CSP é cobrada em guarda.spec.ts, que prova que ela
// está ligada, e em servir.test.ts, que prende o texto.
import type { Page } from '@playwright/test';
import { expect, test } from './apoio/tela';

const ESPERADOS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

/** Abre a página, espera o React assumir e confere os cabeçalhos dela e do primeiro script. */
async function conferir(page: Page, caminho: string) {
  const doScript = page.waitForResponse((r) => r.request().resourceType() === 'script');
  const daPagina = await page.goto(caminho);
  expect(daPagina?.headers()).toMatchObject(ESPERADOS);
  expect((await doScript).headers()).toMatchObject(ESPERADOS);
  // A marca que o React deixa no elemento prova que o script rodou com o nosniff.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector('h1') ?? {}).some((nome) =>
      nome.startsWith('__reactFiber$'),
    ),
  );
}

test('R-15: em português, a página e o script têm os cabeçalhos, e o script roda', async ({
  page,
}) => {
  await conferir(page, '/');
});

test('R-15: em inglês, a página e o script têm os cabeçalhos, e o script roda', async ({
  page,
}) => {
  await conferir(page, '/en/');
});

test('R-15: a 404 tem os cabeçalhos', async ({ request }) => {
  const resposta = await request.get('/nao-existe/');
  expect(resposta.status()).toBe(404);
  expect(resposta.headers()).toMatchObject(ESPERADOS);
});
