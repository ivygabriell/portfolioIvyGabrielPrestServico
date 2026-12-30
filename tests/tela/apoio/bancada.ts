// As páginas de teste, em /bancada/: a do bot, as dos aparelhos e a dos trabalhos. Elas não existem no
// dist/ nem no servidor: o Playwright responde no lugar dele, com os mesmos cabeçalhos, e o código
// passa pelo mesmo Vite do site. Cada teste escolhe a sua com test.use({ nomeDaBancada }).
// https://playwright.dev/docs/api/class-route#route-fulfill e https://vite.dev/guide/api-javascript
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { build, createServer } from 'vite';
import type { NomeDaTela } from '../../../src/aparelhos/telas';
import { test as base } from './tela';

// Uma pasta por processo: na node_modules/.vite, os que abrem juntos numa instalação nova trocam os
// arquivos um do outro, e o Vite falha.
const cacheDir = mkdtempSync(join(tmpdir(), 'bancada-'));
process.once('exit', () => rmSync(cacheDir, { recursive: true, force: true }));

export { expect } from './tela';

type Nome = 'do-bot' | 'dos-aparelhos' | 'dos-exemplos' | 'dos-trabalhos';

async function gerarBancada(nome: Nome, telas: NomeDaTela[] | undefined) {
  const pagina = `./tests/tela/apoio/pagina-${nome}`;
  // Sem porta: ele só converte o TypeScript e o CSS para o Node.
  const vite = await createServer({
    cacheDir,
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  const { Pagina } = await vite.ssrLoadModule(`${pagina}.tsx`);
  const html = renderToString(
    createElement(Pagina as ComponentType<{ telas: typeof telas }>, { telas }),
  );
  await vite.close();

  const resultado = await build({
    logLevel: 'error',
    build: {
      write: false,
      copyPublicDir: false,
      // Num script só: o Playwright não serve o que viria por import().
      rolldownOptions: {
        input: `${pagina}.navegador.tsx`,
        output: { codeSplitting: false },
      },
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
const bancadas: Partial<Record<string, ReturnType<typeof gerarBancada>>> = {};

export const test = base.extend<{
  nomeDaBancada: Nome;
  /** Só estas telas, na dos aparelhos. Sem ela, todas. */
  telasDaBancada: NomeDaTela[] | undefined;
  /** Abre a página e espera até ela carregar, ou só até o HTML ficar pronto. */
  abrirBancada: (ate?: 'domcontentloaded' | 'load') => Promise<void>;
}>({
  nomeDaBancada: ['do-bot', { option: true }],
  telasDaBancada: [undefined, { option: true }],
  abrirBancada: async ({ page, nomeDaBancada, telasDaBancada }, usar) => {
    const bancada = await (bancadas[`${nomeDaBancada} ${telasDaBancada}`] ??= gerarBancada(
      nomeDaBancada,
      telasDaBancada,
    ));
    for (const [caminho, [tipo, body]] of Object.entries(bancada))
      await page.route(caminho, async (rota) => {
        const doSite = await rota.fetch({ url: new URL('/', rota.request().url()).href });
        const headers = Object.entries(doSite.headers())
          // O corpo é outro, e vai sem comprimir.
          .filter(([nome]) => nome !== 'content-encoding')
          .map(([nome, valor]) => [nome, nome === 'content-type' ? tipo : valor]);
        await rota.fulfill({ headers: Object.fromEntries(headers), body });
      });
    await usar(async (ate = 'load') => {
      await page.goto('/bancada/', { waitUntil: ate });
    });
  },
});
