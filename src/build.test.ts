// @vitest-environment jsdom
// O build de verdade, do comando aos arquivos, numa pasta temporária: o dist/ de quem roda os
// testes fica como está.
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { emLinha, versao } from './ler-pagina';

const temporaria = mkdtempSync(join(tmpdir(), 'site-'));
const SAIDA = join(temporaria, 'site');

beforeAll(() => {
  // Sem estes dois, o build leria o número e as fotos de verdade no computador da pessoa.
  const semDados = { WHATSAPP: '', FOTOS: 'silhueta' };
  const env = { ...process.env, AMBIENTE: undefined, SITE_URL: undefined, ...semDados };
  execFileSync(process.execPath, ['scripts/build.mjs', SAIDA], { stdio: 'pipe', env });
}, 60_000);
afterAll(() => {
  rmSync(temporaria, { recursive: true, force: true });
});

const ler = (arquivo: string) => readFileSync(join(SAIDA, arquivo), 'utf8');

const lerPagina = (arquivo: string) => new DOMParser().parseFromString(ler(arquivo), 'text/html');

/** O caminho do script que a página carrega. */
function scriptDe(arquivo: string): string {
  const src = lerPagina(arquivo).querySelector('script')?.getAttribute('src');
  if (!src) throw new Error(`${arquivo} não carrega nenhum script`);
  return src;
}

it('R-03: grava a página em português em index.html', () => {
  expect(ler('index.html')).toMatch(/^<!DOCTYPE html><html lang="pt-BR">/);
});

it('R-03: grava a página em inglês em en/index.html', () => {
  expect(ler('en/index.html')).toMatch(/^<!DOCTYPE html><html lang="en">/);
});

it('R-03: as duas versões gravadas em index.html apontam para os idiomas certos', () => {
  const pagina = lerPagina('index.html');
  expect([versao(pagina, 'pt-BR'), versao(pagina, 'en')]).toEqual(['/', '/en/']);
});

it('R-03: as duas versões gravadas em en/index.html apontam para os idiomas certos', () => {
  const pagina = lerPagina('en/index.html');
  expect([versao(pagina, 'pt-BR'), versao(pagina, 'en')]).toEqual(['/', '/en/']);
});

it('index.html não traz nada em linha', () => {
  expect(emLinha(lerPagina('index.html'))).toEqual([]);
});

it('en/index.html não traz nada em linha', () => {
  expect(emLinha(lerPagina('en/index.html'))).toEqual([]);
});

// Os scripts do Vite usam import: sem type="module", o navegador os recusa.
it('a página em português carrega o script como módulo', () => {
  expect(lerPagina('index.html').querySelector('script')?.type).toBe('module');
});

it('a página em inglês carrega o script como módulo', () => {
  expect(lerPagina('en/index.html').querySelector('script')?.type).toBe('module');
});

it('o script da página em português existe e só traz os textos em português', () => {
  const script = ler(scriptDe('index.html'));
  expect(script).toContain('da sua empresa');
  expect(script).not.toContain('your company');
});

it('o script da página em inglês existe e só traz os textos em inglês', () => {
  const script = ler(scriptDe('en/index.html'));
  expect(script).toContain('your company');
  expect(script).not.toContain('da sua empresa');
});

it('a página já pede o arquivo que o script importa, sem esperar o script chegar', () => {
  const importado = /from\s*"\.\/([^"]+)"/.exec(ler(scriptDe('en/index.html')))?.[1];
  const link = `link[rel="modulepreload"][href="/assets/${importado}"]`;
  expect(lerPagina('en/index.html').querySelectorAll(link)).toHaveLength(1);
});

/** O que a página e o estilo dela pedem ao site. */
function pedidos(arquivo: string): string[] {
  const daPagina = [
    ...lerPagina(arquivo).querySelectorAll('script, link:not([rel="alternate"])'),
  ].map((elemento) => elemento.getAttribute('src') ?? elemento.getAttribute('href') ?? '');
  const estilos = daPagina.filter((endereco) => endereco.endsWith('.css'));
  const dosEstilos = estilos.flatMap((estilo) =>
    [...ler(estilo).matchAll(/url\(["']?([^"')]+)/g)].map(([, endereco = '']) => endereco),
  );
  return [...daPagina, ...dosEstilos];
}

it('R-15: tudo o que a página em português pede existe, com a fonte no estilo', () => {
  const enderecos = pedidos('index.html');
  expect(enderecos.filter((endereco) => !existsSync(join(SAIDA, endereco)))).toEqual([]);
  expect(enderecos.filter((endereco) => endereco === '/figtree.woff2')).toHaveLength(2);
});

it('R-15: tudo o que a página em inglês pede existe, com a fonte no estilo', () => {
  const enderecos = pedidos('en/index.html');
  expect(enderecos.filter((endereco) => !existsSync(join(SAIDA, endereco)))).toEqual([]);
  expect(enderecos.filter((endereco) => endereco === '/figtree.woff2')).toHaveLength(2);
});

it('o estilo sai com o hash do conteúdo no nome', () => {
  const estilo = lerPagina('index.html').querySelector('link[rel="stylesheet"]');
  expect(estilo?.getAttribute('href')).toMatch(/^\/assets\/[\w-]+-[\w-]{8}\.css$/);
});

it('não deixa o gerador, que é código de servidor, no computador', () => {
  expect(existsSync('dist-ssr')).toBe(false);
});

it('R-02: toda página gravada sem AMBIENTE traz noindex', () => {
  const paginas = globSync('**/*.html', { cwd: SAIDA });
  const semMarca = paginas.filter(
    (arquivo) =>
      lerPagina(arquivo).querySelector('meta[name="robots"]')?.getAttribute('content') !==
      'noindex',
  );
  expect({ total: paginas.length, semMarca }).toEqual({ total: 4, semMarca: [] });
});

// No computador da pessoa, as fotos existem: um teste não pode copiá-las para a pasta temporária.
it('R-01: as imagens com nome de foto são as silhuetas de public/', () => {
  const fotos = globSync('foto-*.webp', { cwd: SAIDA });
  const trocadas = fotos.filter(
    (arquivo) => !readFileSync(join(SAIDA, arquivo)).equals(readFileSync(join('public', arquivo))),
  );
  expect({ total: fotos.length, trocadas }).toEqual({ total: 4, trocadas: [] });
});
