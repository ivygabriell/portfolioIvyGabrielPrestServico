// R-15: os cabeçalhos que chegam ao navegador. A CSP é cobrada em guarda.spec.ts, que prova que ela
// está ligada, e em servir.test.ts, que prende o texto.
import type { Page } from '@playwright/test';
import { esperarReact } from './apoio/react';
import { expect, test } from './apoio/tela';

const CSP = "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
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
  await esperarReact(page);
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

// Sem a barra e com ela: na Cloudflare, o endereço que não existe responde 404 sem redirecionar.
for (const caminho of ['/nao-existe', '/nao-existe/', '/en/nao-existe', '/en/nao-existe/'])
  test(`R-15: a 404 de ${caminho} tem os cabeçalhos e a CSP`, async ({ request }) => {
    const resposta = await request.get(caminho, { maxRedirects: 0 });
    expect(resposta.status()).toBe(404);
    expect(resposta.headers()).toMatchObject({ ...ESPERADOS, 'content-security-policy': CSP });
  });

test('R-15: o redirecionamento para a barra final tem os cabeçalhos e a CSP', async ({
  request,
}) => {
  const resposta = await request.get('/en', { maxRedirects: 0 });
  expect([resposta.status(), resposta.headers().location]).toEqual([307, '/en/']);
  expect(resposta.headers()).toMatchObject({ ...ESPERADOS, 'content-security-policy': CSP });
});

// O endereço do arquivo da 404 responde 200, e um buscador poderia guardá-lo.
for (const caminho of ['/404/', '/en/404/'])
  test(`R-16: ${caminho} responde sem outro salto e pede para não aparecer`, async ({
    request,
  }) => {
    const resposta = await request.get(caminho, { maxRedirects: 0 });
    expect(resposta.status()).toBe(200);
    expect(await resposta.text()).toContain('<meta name="robots" content="noindex"');
  });
