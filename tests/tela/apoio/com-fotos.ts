// A página de prova das fotos, em /fotos/. Ela não existe no dist/: o Playwright responde no lugar do
// servidor. As imagens são as do dist/ de verdade. Ela não tem script: as fotos não precisam.
// https://playwright.dev/docs/api/class-route#route-fulfill e https://vite.dev/guide/api-javascript
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { test as base } from './tela';

export { expect } from './tela';

const APOIO = './tests/tela/apoio/pagina-das-fotos';

async function gerarPagina() {
  // Uma pasta por processo: na mesma, eles apagam os arquivos uns dos outros.
  const cacheDir = mkdtempSync(join(tmpdir(), 'fotos-'));
  // Sem porta: ele só converte o TypeScript e o CSS para o Node.
  const vite = await createServer({
    cacheDir,
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  const lerCss = async (arquivo: string) =>
    String((await vite.ssrLoadModule(`${arquivo}.css?inline`)).default);
  const { PaginaDasFotos } = await vite.ssrLoadModule(`${APOIO}.tsx`);
  const html = renderToString(createElement(PaginaDasFotos as ComponentType));
  const css = (await lerCss('./src/fotos/fotos')) + (await lerCss(APOIO));
  await vite.close();
  rmSync(cacheDir, { recursive: true, force: true });
  return { html: `<!DOCTYPE html>${html}`, css };
}

/** Uma vez por processo de teste. */
let pagina: ReturnType<typeof gerarPagina> | undefined;

export const test = base.extend<{ porPaginaDasFotos: undefined }>({
  porPaginaDasFotos: [
    async ({ page }, usar) => {
      const { html, css } = await (pagina ??= gerarPagina());
      const arquivos = { '/fotos/': ['text/html', html], '/fotos/estilo.css': ['text/css', css] };
      for (const [caminho, [tipo, body]] of Object.entries(arquivos))
        await page.route(caminho, async (rota) => {
          // Com os cabeçalhos do site, e por isso com a mesma CSP.
          const doSite = await rota.fetch({ url: new URL('/', rota.request().url()).href });
          const headers = { ...doSite.headers(), 'content-type': `${tipo}; charset=utf-8` };
          // O corpo é outro, e vai sem comprimir.
          await rota.fulfill({
            headers: Object.fromEntries(
              Object.entries(headers).filter(([nome]) => nome !== 'content-encoding'),
            ),
            body: body ?? '',
          });
        });
      await usar(undefined);
    },
    { auto: true },
  ],
});
