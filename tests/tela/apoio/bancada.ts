// As páginas de teste, em /bancada/: a do bot e as dos aparelhos. Elas não existem no dist/ nem no
// servidor: o Playwright responde no lugar dele, com os mesmos cabeçalhos, e o código passa pelo
// mesmo Vite do site. Cada teste escolhe a sua com test.use({ nomeDaBancada }).
// https://playwright.dev/docs/api/class-route#route-fulfill e https://vite.dev/guide/api-javascript
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { build, createServer } from 'vite';
import { test as base } from './tela';

export { expect } from './tela';

type Nome = 'do-bot' | 'dos-aparelhos' | 'dos-exemplos';

async function gerarBancada(nome: Nome) {
  const pagina = `./tests/tela/apoio/pagina-${nome}`;
  // Sem porta: ele só converte o TypeScript e o CSS para o Node.
  const vite = await createServer({
    // Uma pasta para cada processo: na mesma, eles apagam os arquivos uns dos outros.
    cacheDir: `node_modules/.vite/bancada-${process.env.TEST_PARALLEL_INDEX}`,
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  const { Pagina } = await vite.ssrLoadModule(`${pagina}.tsx`);
  const html = renderToString(createElement(Pagina as ComponentType));
  await vite.close();

  const resultado = await build({
    logLevel: 'error',
    build: {
      write: false,
      copyPublicDir: false,
      rolldownOptions: { input: `${pagina}.navegador.tsx` },
    },
  });
  const arquivos = 'output' in resultado ? resultado.output : [];
  const script = arquivos.find((arquivo) => arquivo.type === 'chunk');
  const estilo = arquivos.find(({ fileName }) => fileName.endsWith('.css'));
  if (script?.type !== 'chunk' || estilo?.type !== 'asset')
    throw new Error('o Vite não gerou a bancada.');
  const marcas =
    '<link rel="stylesheet" href="/bancada/estilo.css"><script type="module" src="/bancada/script.js"></script>';
  return {
    '/bancada/': [
      'text/html; charset=utf-8',
      `<!DOCTYPE html>${html.replace('</head>', `${marcas}</head>`)}`,
    ],
    '/bancada/estilo.css': ['text/css; charset=utf-8', String(estilo.source)],
    '/bancada/script.js': ['text/javascript; charset=utf-8', script.code],
  } as const;
}

/** Cada uma, uma vez por processo de teste. */
const bancadas: Partial<Record<Nome, ReturnType<typeof gerarBancada>>> = {};

export const test = base.extend<{ nomeDaBancada: Nome; abrirBancada: () => Promise<void> }>({
  nomeDaBancada: ['do-bot', { option: true }],
  abrirBancada: async ({ page, nomeDaBancada }, usar) => {
    const bancada = await (bancadas[nomeDaBancada] ??= gerarBancada(nomeDaBancada));
    for (const [caminho, [tipo, body]] of Object.entries(bancada))
      await page.route(caminho, async (rota) => {
        const doSite = await rota.fetch({ url: new URL('/', rota.request().url()).href });
        const headers = Object.entries(doSite.headers())
          // O corpo é outro, e vai sem comprimir.
          .filter(([nome]) => nome !== 'content-encoding')
          .map(([nome, valor]) => [nome, nome === 'content-type' ? tipo : valor]);
        await rota.fulfill({ headers: Object.fromEntries(headers), body });
      });
    await usar(async () => {
      await page.goto('/bancada/');
    });
  },
});
