// O servidor dos testes de tela, com um wrangler.json e um dist/ de mentira em cada teste.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { get, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { criarServidor } from '../../scripts/servir.mjs';

const ASSETS = {
  directory: './dist',
  html_handling: 'force-trailing-slash',
  not_found_handling: '404-page',
};

let pasta: string;
let fechar = () => {};

const escrever = (arquivo: string, conteudo: string) =>
  writeFileSync(join(pasta, arquivo), conteudo);

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'servir-'));
  mkdirSync(join(pasta, 'dist/en'), { recursive: true });
  escrever('wrangler.json', JSON.stringify({ name: 'teste', assets: ASSETS }));
  escrever('dist/_headers', '/*\n  X-Teste: um\n');
  escrever('dist/index.html', 'início');
  escrever('dist/en/index.html', 'home');
  escrever('dist/404.html', 'não existe');
  escrever('dist/en/404.html', 'not found');
  escrever('dist/script.js', 'export {};');
  escrever('segredo.txt', 'fora do dist');
});

afterEach(() => {
  fechar();
  fechar = () => {};
  rmSync(pasta, { recursive: true, force: true });
});

type Resposta = { codigo: number | undefined; headers: IncomingHttpHeaders; corpo: string };

/** Sobe o servidor e devolve quem pede um endereço a ele, escrito sem nenhum ajuste. */
async function servir() {
  const servidor = criarServidor(pasta);
  await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  fechar = () => servidor.close();
  const { port } = servidor.address() as AddressInfo;
  // O fetch trocaria a barra invertida pela comum antes de pedir.
  return (path: string) =>
    new Promise<Resposta>((pronto, falhou) => {
      get({ host: '127.0.0.1', port, path, agent: false }, async (resposta) => {
        const partes = await resposta.toArray();
        const corpo = Buffer.concat(partes).toString();
        pronto({ codigo: resposta.statusCode, headers: resposta.headers, corpo });
      }).on('error', falhou);
    });
}

/** Sobe o servidor e pede um endereço só. */
const pedir = async (path: string) => (await servir())(path);

it('serve a página de cada pasta', async () => {
  const { codigo, headers, corpo } = await pedir('/en/');
  expect([codigo, headers['content-type'], corpo]).toEqual([
    200,
    'text/html; charset=utf-8',
    'home',
  ]);
});

it('serve o script com o tipo que o navegador aceita como módulo', async () => {
  const { headers } = await pedir('/script.js');
  expect(headers['content-type']).toBe('text/javascript; charset=utf-8');
});

/** Pede o script com o fetch, que abre o gzip. */
async function pedirScript(aceita: string) {
  const servidor = criarServidor(pasta);
  await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  fechar = () => servidor.close();
  const endereco = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/script.js`;
  const resposta = await fetch(endereco, { headers: { 'accept-encoding': aceita } });
  return [resposta.headers.get('content-encoding'), await resposta.text()];
}

// A Cloudflare comprime: sem isto, o Lighthouse mediria o JavaScript inteiro.
// https://developers.cloudflare.com/speed/optimization/content/compression/
it('comprime com gzip para quem aceita', async () => {
  expect(await pedirScript('gzip')).toEqual(['gzip', 'export {};']);
});

it('não comprime para quem não aceita gzip', async () => {
  expect(await pedirScript('identity')).toEqual([null, 'export {};']);
});

// Os endereços abaixo foram pedidos ao servidor de verdade da Cloudflare (wrangler dev 4.177.0),
// em 2026-12-29, com as mesmas páginas. As respostas esperadas são as dele.
// https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/#force-trailing-slashes
it.each([
  ['/en', '/en/'],
  ['/en?origem=teste', '/en/?origem=teste'],
  ['/index.html', '/'],
  ['/en/index.html', '/en/'],
  ['/en/index', '/en/'],
  ['/404.html', '/404/'],
  ['/404', '/404/'],
  ['/en/404.html', '/en/404/'],
])('leva %s a %s com 307 e os cabeçalhos', async (endereco, destino) => {
  const { codigo, headers } = await pedir(endereco);
  expect([codigo, headers.location, headers['x-teste']]).toEqual([307, destino, 'um']);
});

it.each([
  ['/404/', 'não existe'],
  ['/en/404/', 'not found'],
])('serve em %s a página do arquivo .html, com 200', async (endereco, pagina) => {
  const { codigo, corpo } = await pedir(endereco);
  expect([codigo, corpo]).toEqual([200, pagina]);
});

// https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/#custom-404-pages
it.each([
  '/nao-existe/',
  '/nao-existe',
  '/nao-existe.js',
  '/end',
  '/EN/',
  '/assets/',
  '/script.js/',
  '/n%C3%A3o',
  '/api/x/',
])('R-16: %s responde 404 em português, com os cabeçalhos', async (endereco) => {
  const { codigo, headers, corpo } = await pedir(endereco);
  expect([codigo, corpo, headers['x-teste']]).toEqual([404, 'não existe', 'um']);
});

it.each(['/en/nao-existe/', '/en/nao-existe', '/en/a/b/c.js', `/en/${'a'.repeat(300)}/`])(
  'R-16: %s responde 404 em inglês, com os cabeçalhos',
  async (endereco) => {
    const { codigo, headers, corpo } = await pedir(endereco);
    expect([codigo, corpo, headers['x-teste']]).toEqual([404, 'not found', 'um']);
  },
);

it('sem nenhum 404.html, responde 404 com o corpo vazio e os cabeçalhos', async () => {
  rmSync(join(pasta, 'dist/404.html'));
  rmSync(join(pasta, 'dist/en/404.html'));
  const { codigo, headers, corpo } = await pedir('/en/nao-existe/');
  expect([codigo, corpo, headers['x-teste']]).toEqual([404, '', 'um']);
});

it('não serve o _headers, que é só configuração', async () => {
  expect((await pedir('/_headers')).codigo).toBe(404);
});

// O endereço certo é o decodificado e codificado de novo, com uma barra de cada vez.
// https://github.com/cloudflare/workers-sdk/blob/main/packages/workers-shared/asset-worker/src/handler.ts
it.each([
  ['//en/', '/en/'],
  ['/en//', '/en/'],
  ['/%65n/', '/en/'],
  ['///example.com/a?b=1', '/example.com/a?b=1'],
  ['/\\example.com/a', '/example.com/a'],
  ['/%2f%2Fexample.com/a', '/example.com/a'],
  ['/a@b', '/a%40b'],
  ['/%', '/%25'],
  ['/..%2fsegredo.txt', '/../segredo.txt'],
])('leva %s a %s, no próprio site', async (endereco, destino) => {
  const { codigo, headers } = await pedir(endereco);
  expect([codigo, headers.location]).toEqual([307, destino]);
});

it('com o endereço de outro site no lugar do caminho, fica no próprio site', async () => {
  const { headers } = await pedir('http://example.com/a');
  expect(new URL(headers.location ?? '', 'http://site.test/').host).toBe('site.test');
});

it('não entrega arquivo de fora do dist/', async () => {
  expect((await pedir('/../segredo.txt')).corpo).toBe('não existe');
});

it('atende o pedido seguinte depois de um endereço mal escrito', async () => {
  const pedirMais = await servir();
  await pedirMais('/%.js');
  expect((await pedirMais('/en/')).codigo).toBe(200);
});

it('aplica o cabeçalho só nos caminhos da regra', async () => {
  escrever('dist/_headers', '# só o inglês\n/en/*\n  X-Teste: dois: três\n');
  const pedirMais = await servir();
  const [dentro, fora] = [await pedirMais('/en/'), await pedirMais('/')];
  expect([dentro.headers['x-teste'], fora.headers['x-teste']]).toEqual(['dois: três', undefined]);
});

// A Cloudflare ignora em silêncio a linha que não entende: o site iria ao ar sem o cabeçalho.
// https://developers.cloudflare.com/workers/static-assets/headers/#attach-a-header
it.each([
  ['um cabeçalho sem caminho antes', 'X-Teste: um', 'X-Teste: um'],
  ['uma linha sem dois-pontos', '/*\n  X-Teste um', 'X-Teste um'],
  ['um nome com espaço', '/*\n  X Teste: um', 'X Teste: um'],
  ['um cabeçalho sem valor', '/*\n  X-Teste:', 'X-Teste:'],
  ['a retirada de um cabeçalho', '/*\n  ! X-Teste', '! X-Teste'],
  ['um valor com o trecho do endereço', '/*\n  X-Teste: :splat', ':splat'],
  ['um caminho com nome', '/:pagina\n  X-Teste: um', '/:pagina'],
  ['um caminho com dois asteriscos', '/*/a/*\n  X-Teste: um', '/*/a/*'],
  ['um endereço completo', 'https://example.com/*\n  X-Teste: um', 'https://example.com/*'],
  ['um caminho que sobe de pasta', '/en/../*\n  X-Teste: um', '/en/../*'],
  ['uma regra sem cabeçalho', '/en/\n/*\n  X-Teste: um', 'sem cabeçalho'],
  ['uma linha longa demais', `/*\n  X-Teste: ${'a'.repeat(2000)}`, '2.000'],
  ['o mesmo cabeçalho em duas regras', '/*\n  X-Teste: um\n/en/\n  x-teste: dois', 'x-teste'],
])('recusa, no _headers, %s', (_, headers, motivo) => {
  escrever('dist/_headers', headers);
  expect(() => criarServidor(pasta)).toThrow(motivo);
});

it('aceita os campos do wrangler.json que não mudam a resposta', () => {
  const semResposta = { compatibility_date: '2026-12-17', workers_dev: false, preview_urls: false };
  escrever('wrangler.json', JSON.stringify({ name: 'teste', ...semResposta, assets: ASSETS }));
  expect(() => criarServidor(pasta)).not.toThrow();
});

it.each([
  ['código no servidor', { main: 'src/index.js', assets: ASSETS }, 'main'],
  ['outro campo de assets', { assets: { ...ASSETS, run_worker_first: true } }, 'run_worker_first'],
  ['outra pasta', { assets: { ...ASSETS, directory: './public' } }, 'directory'],
  ['outra barra final', { assets: { ...ASSETS, html_handling: 'none' } }, 'html_handling'],
  ['outra 404', { assets: { ...ASSETS, not_found_handling: 'none' } }, 'not_found_handling'],
  ['a falta de assets', { name: 'teste' }, 'directory'],
])('recusa, no wrangler.json, %s', (_, config, motivo) => {
  escrever('wrangler.json', JSON.stringify(config));
  expect(() => criarServidor(pasta)).toThrow(motivo);
});

it.each(['_redirects', '.assetsignore', '_worker.js'])('recusa um dist/ com %s', (arquivo) => {
  escrever(`dist/${arquivo}`, '');
  expect(() => criarServidor(pasta)).toThrow(arquivo);
});

it('recusa duas páginas para o mesmo endereço', () => {
  escrever('dist/en.html', 'outra');
  expect(() => criarServidor(pasta)).toThrow('/en/');
});

it('recusa servir sem o build', () => {
  rmSync(join(pasta, 'dist'), { recursive: true });
  expect(() => criarServidor(pasta)).toThrow('npm run build');
});

it('R-15: o _headers do site manda a CSP e os dois cabeçalhos em todo caminho', () => {
  expect(readFileSync('public/_headers', 'utf8').replace(/^#.*\n/gm, '')).toBe(
    [
      '/*',
      "  Content-Security-Policy: default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
      '  X-Content-Type-Options: nosniff',
      '  Referrer-Policy: strict-origin-when-cross-origin',
      '',
    ].join('\n'),
  );
});
