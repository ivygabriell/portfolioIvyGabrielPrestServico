// O servidor dos testes de tela, com um vercel.json e um dist/ de mentira em cada teste.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { criarServidor } from '../../scripts/servir.mjs';

const REGRA = { source: '/(.*)', headers: [{ key: 'X-Teste', value: 'um' }] };

let pasta: string;
let porta: number;
let fechar = () => {};

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'servir-'));
  mkdirSync(join(pasta, 'dist/en'), { recursive: true });
  writeFileSync(join(pasta, 'dist/index.html'), 'início');
  writeFileSync(join(pasta, 'dist/en/index.html'), 'home');
  writeFileSync(join(pasta, 'dist/script.js'), 'export {};');
  writeFileSync(join(pasta, 'segredo.txt'), 'fora do dist');
});

afterEach(() => {
  fechar();
  fechar = () => {};
  rmSync(pasta, { recursive: true, force: true });
});

function criar(config: object) {
  writeFileSync(join(pasta, 'vercel.json'), JSON.stringify(config));
  return criarServidor(pasta);
}

/** Sobe o servidor e devolve quem pede um caminho a ele, sem seguir redirecionamento. */
async function servir(config: object = { trailingSlash: true, headers: [REGRA] }) {
  const servidor = criar(config);
  await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  fechar = () => servidor.close();
  porta = (servidor.address() as AddressInfo).port;
  return (caminho: string, headers = {}) =>
    fetch(`http://127.0.0.1:${porta}${caminho}`, { redirect: 'manual', headers });
}

it('serve a página de cada pasta', async () => {
  const pedir = await servir();
  const resposta = await pedir('/en/');
  expect([resposta.status, resposta.headers.get('content-type'), await resposta.text()]).toEqual([
    200,
    'text/html; charset=utf-8',
    'home',
  ]);
});

it('serve o script com o tipo que o navegador aceita como módulo', async () => {
  const pedir = await servir();
  const resposta = await pedir('/script.js');
  expect(resposta.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
});

// A Vercel comprime: sem isto, o Lighthouse mediria o JavaScript inteiro.
// https://vercel.com/docs/how-vercel-cdn-works/compression
it('comprime com gzip para quem aceita', async () => {
  const pedir = await servir();
  const resposta = await pedir('/script.js');
  expect([resposta.headers.get('content-encoding'), await resposta.text()]).toEqual([
    'gzip',
    'export {};',
  ]);
});

it('não comprime para quem não aceita gzip', async () => {
  const pedir = await servir();
  const resposta = await pedir('/script.js', { 'accept-encoding': 'identity' });
  expect([resposta.headers.get('content-encoding'), await resposta.text()]).toEqual([
    null,
    'export {};',
  ]);
});

it('aplica o cabeçalho do vercel.json, com o valor que está no arquivo', async () => {
  const pedir = await servir({
    trailingSlash: true,
    headers: [{ source: '/(.*)', headers: [{ key: 'X-Teste', value: 'dois' }] }],
  });
  expect((await pedir('/')).headers.get('x-teste')).toBe('dois');
});

it('aplica o cabeçalho só nos caminhos da regra', async () => {
  const pedir = await servir({ trailingSlash: true, headers: [{ ...REGRA, source: '/en/(.*)' }] });
  const [dentro, fora] = [await pedir('/en/'), await pedir('/')];
  expect([dentro.headers.get('x-teste'), fora.headers.get('x-teste')]).toEqual(['um', null]);
});

// https://vercel.com/docs/project-configuration/vercel-json#trailingslash
it('leva /en a /en/ com 308 e mantém a busca do endereço', async () => {
  const pedir = await servir();
  const resposta = await pedir('/en?origem=teste');
  expect([resposta.status, resposta.headers.get('location')]).toEqual([308, '/en/?origem=teste']);
});

it('responde 404, com os cabeçalhos, num endereço que não existe', async () => {
  const pedir = await servir();
  const resposta = await pedir('/nao-existe/');
  expect([resposta.status, resposta.headers.get('x-teste')]).toEqual([404, 'um']);
});

it('responde 404 num arquivo que não existe', async () => {
  const pedir = await servir();
  expect((await pedir('/nao-existe.js')).status).toBe(404);
});

const NAO_ENCONTRADAS = [
  { source: '/en/(.*)', destination: '/en/404.html', statusCode: 404 },
  { source: '/loja/(.*)', destination: '/en/404.html' },
];

/** O código, o corpo e o cabeçalho da regra em cada caminho, com as duas páginas de 404. */
async function pedir404(caminho: string) {
  writeFileSync(join(pasta, 'dist/404.html'), 'não existe');
  writeFileSync(join(pasta, 'dist/en/404.html'), 'not found');
  const pedir = await servir({ trailingSlash: true, headers: [REGRA], rewrites: NAO_ENCONTRADAS });
  const resposta = await pedir(caminho);
  return [resposta.status, await resposta.text(), resposta.headers.get('x-teste')];
}

// https://vercel.com/docs/routing/custom-404-pages#add-a-404.html-file-to-a-static-site
it('R-16: fora de uma regra, o 404.html da raiz responde com 404 e os cabeçalhos', async () => {
  expect(await pedir404('/nao-existe/')).toEqual([404, 'não existe', 'um']);
});

it('R-16: a regra de rewrite responde com a página e o código dela, e os cabeçalhos', async () => {
  expect(await pedir404('/en/nao-existe/')).toEqual([404, 'not found', 'um']);
});

it('R-16: sem statusCode, a regra de rewrite responde 200', async () => {
  expect(await pedir404('/loja/nao-existe/')).toEqual([200, 'not found', 'um']);
});

it('R-16: o arquivo que existe vale mais que a regra de rewrite', async () => {
  expect(await pedir404('/en/')).toEqual([200, 'home', 'um']);
});

it('R-16: /en/nao-existe ganha a barra antes da regra de rewrite', async () => {
  expect((await pedir404('/en/nao-existe'))[0]).toBe(308);
});

it('recusa uma regra de rewrite com condição', () => {
  const regra = { source: '/en/(.*)', destination: '/en/404.html', has: [] };
  expect(() => criar({ trailingSlash: true, rewrites: [regra] })).toThrow('has');
});

it('recusa uma regra de rewrite que leva a outro site', () => {
  const regra = { source: '/en/(.*)', destination: 'https://example.com/' };
  expect(() => criar({ trailingSlash: true, rewrites: [regra] })).toThrow('https://example.com/');
});

it('recusa uma regra de rewrite que leva a outro site sem dizer o protocolo', () => {
  const regra = { source: '/en/(.*)', destination: '//example.com/' };
  expect(() => criar({ trailingSlash: true, rewrites: [regra] })).toThrow('//example.com/');
});

it('não entrega arquivo de fora do dist/', async () => {
  const pedir = await servir();
  expect((await pedir('/..%2fsegredo.txt')).status).toBe(404);
});

it('responde 404 num endereço mal escrito, sem cair', async () => {
  const pedir = await servir();
  expect((await pedir('/%.js')).status).toBe(404);
});

it('responde 404 num endereço longo demais e atende o pedido seguinte', async () => {
  const pedir = await servir();
  const longo = await pedir(`/en/${'a'.repeat(300)}/`);
  const seguinte = await pedir('/en/');
  expect([longo.status, seguinte.status]).toEqual([404, 200]);
});

/** Para onde o servidor manda o navegador que pediu este endereço, escrito sem nenhum ajuste. */
async function destinoDe(endereco: string) {
  await servir();
  const location = await new Promise<string | undefined>((pronto, falhou) => {
    // O fetch trocaria a barra invertida pela comum antes de pedir.
    get({ host: '127.0.0.1', port: porta, path: endereco, agent: false }, (resposta) => {
      resposta.resume();
      pronto(resposta.headers.location);
    }).on('error', falhou);
  });
  return new URL(location ?? '', 'http://site.test/').href;
}

it('com barras repetidas no início, fica no próprio site com uma só', async () => {
  expect(await destinoDe('///example.com/a?b=1')).toBe('http://site.test/example.com/a/?b=1');
});

it('com a barra invertida no início, que o navegador lê como barra, fica no próprio site', async () => {
  expect(await destinoDe('/\\example.com/a')).toBe('http://site.test/example.com/a/');
});

it('com o endereço de outro site no lugar do caminho, fica no próprio site', async () => {
  expect(await destinoDe('http://example.com/a')).toBe('http://site.test/http://example.com/a/');
});

it('com as barras do início codificadas, fica no próprio site', async () => {
  expect(await destinoDe('/%2f%2Fexample.com/a')).toBe('http://site.test/%2f%2Fexample.com/a/');
});

it('serve a página de um endereço com barras repetidas no início', async () => {
  const pedir = await servir();
  expect(await (await pedir('//en/')).text()).toBe('home');
});

it('aceita a chave git, que não muda a resposta', () => {
  expect(() => criar({ trailingSlash: true, git: { deploymentEnabled: false } })).not.toThrow();
});

it('recusa um recurso do vercel.json que não entende', () => {
  expect(() => criar({ trailingSlash: true, redirects: [] })).toThrow('redirects');
});

it('recusa um vercel.json sem trailingSlash: true', () => {
  expect(() => criar({ headers: [REGRA] })).toThrow('trailingSlash');
});

it('recusa uma regra de cabeçalho com condição', () => {
  const regra = { ...REGRA, has: [{ type: 'query', key: 'x' }] };
  expect(() => criar({ trailingSlash: true, headers: [regra] })).toThrow('has');
});

it('recusa um source que não entende', () => {
  const regra = { ...REGRA, source: '/:caminho*' };
  expect(() => criar({ trailingSlash: true, headers: [regra] })).toThrow('/:caminho*');
});

it('recusa o mesmo cabeçalho em duas regras', () => {
  const outra = { source: '/en/', headers: [{ key: 'x-teste', value: 'dois' }] };
  expect(() => criar({ trailingSlash: true, headers: [REGRA, outra] })).toThrow('x-teste');
});

it('recusa servir sem o build', () => {
  rmSync(join(pasta, 'dist'), { recursive: true });
  expect(() => criar({ trailingSlash: true })).toThrow('npm run build');
});

it('R-15: o vercel.json do site manda a CSP e os dois cabeçalhos em todo caminho', () => {
  const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  expect(headers).toEqual([
    {
      source: '/(.*)',
      headers: [
        {
          key: 'Content-Security-Policy',
          value: "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
        },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ]);
});

it('R-16: o vercel.json do site só troca a página de 404 dentro de /en/', () => {
  const { rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  expect(rewrites).toEqual([{ source: '/en/(.*)', destination: '/en/404.html', statusCode: 404 }]);
});
