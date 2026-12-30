// @vitest-environment jsdom
// Uma página com mais HTML que o pedaço padrão do React, como a das telas de exemplo. Acima dele,
// o React tira os <Suspense> do lugar e os devolve com scripts em linha, que a política de conteúdo
// bloqueia: a tela sumiria, com e sem JavaScript.
import { expect, it, vi } from 'vitest';
import { Ilha } from './aparelhos/Ilha';
import { gerarPaginas } from './gerar';
import { emLinha } from './ler-pagina';

// No jsdom, SSR é falso, e a Ilha esperaria para sempre.
vi.stubEnv('SSR', true);

const TEXTO = 'tela de exemplo '.repeat(1000);

vi.mock('./paginas/Inicio', () => ({
  Inicio: () => (
    <html lang="pt-BR">
      <head />
      <body>
        <main>
          <Ilha>
            <span>{TEXTO}</span>
          </Ilha>
          <Ilha>
            <span>{TEXTO}</span>
          </Ilha>
        </main>
      </body>
    </html>
  ),
}));

async function lerPagina(arquivo: string): Promise<Document> {
  const arquivos = { pt: '/pt.js', en: '/en.js', abertura: '/abertura.js', estilo: '/estilo.css' };
  const html = (await gerarPaginas(arquivos)).get(arquivo) ?? '';
  return new DOMParser().parseFromString(html, 'text/html');
}

it('R-15: uma página grande em português sai inteira no lugar, sem script em linha', async () => {
  const pagina = await lerPagina('index.html');
  expect(emLinha(pagina)).toEqual([]);
  expect(pagina.querySelectorAll('main > .aparelho > span')).toHaveLength(2);
});

it('R-15: uma página grande em inglês sai inteira no lugar, sem script em linha', async () => {
  const pagina = await lerPagina('en/index.html');
  expect(emLinha(pagina)).toEqual([]);
  expect(pagina.querySelectorAll('main > .aparelho > span')).toHaveLength(2);
});
