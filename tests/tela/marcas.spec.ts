// R-02 e R-03: as marcas dos buscadores estão só no HTML pronto (src/gerar.tsx). O React, ao
// assumir a página no navegador, não pode apagá-las nem repeti-las. O build aqui é o de prévia.
import type { Page } from '@playwright/test';
import { expect, test } from './apoio/tela';

/** Abre a página, espera o React assumir e devolve as marcas e os avisos do console. */
async function marcasDepoisDoReact(page: Page, caminho: string) {
  const avisos: string[] = [];
  page.on('console', (mensagem) => {
    if (/^(error|warning)$/.test(mensagem.type())) avisos.push(mensagem.text());
  });
  page.on('pageerror', (erro) => avisos.push(erro.message));

  await page.goto(caminho);
  // A marca que o React deixa no elemento é o único sinal de que ele assumiu.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector('h1') ?? {}).some((nome) =>
      nome.startsWith('__reactFiber$'),
    ),
  );
  const marcas = await page
    .locator('head > link[rel="alternate"], head > meta[name="robots"]')
    .evaluateAll((elementos) =>
      elementos.map((elemento) =>
        elemento.matches('meta')
          ? `robots: ${elemento.getAttribute('content')}`
          : `${elemento.getAttribute('hreflang')}: ${elemento.getAttribute('href')}`,
      ),
    );
  return { marcas: marcas.sort(), avisos };
}

const DA_PREVIA = { marcas: ['en: /en/', 'pt-BR: /', 'robots: noindex'], avisos: [] };

test('R-02: em português, o React mantém o noindex e os dois idiomas', async ({ page }) => {
  expect(await marcasDepoisDoReact(page, '/')).toEqual(DA_PREVIA);
});

test('R-02: em inglês, o React mantém o noindex e os dois idiomas', async ({ page }) => {
  expect(await marcasDepoisDoReact(page, '/en/')).toEqual(DA_PREVIA);
});
