// @vitest-environment jsdom
// R-02: o build de verdade, do comando aos arquivos, numa cópia do projeto. As regras, uma a uma,
// estão em ambiente.test.ts; aqui se prova que o build as obedece.
import { existsSync, globSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { copiarProjeto, escrever, ligarChat, rodar } from './projeto';

const BUILD = [process.execPath, 'scripts/build.mjs'];
const PRODUCAO = { AMBIENTE: 'producao', SITE_URL: 'https://example.com' };

let pasta: string;
beforeEach(() => {
  pasta = copiarProjeto();
  escrever(pasta, 'dist/index.html', 'o build anterior');
});
afterEach(() => {
  rmSync(pasta, { recursive: true, force: true });
});

const existeDist = () => existsSync(join(pasta, 'dist'));

/** O valor da marca dos buscadores em cada página gravada. */
const robots = () =>
  Object.fromEntries(
    globSync('**/*.html', { cwd: join(pasta, 'dist') }).map((arquivo) => {
      const html = readFileSync(join(pasta, 'dist', arquivo), 'utf8');
      const pagina = new DOMParser().parseFromString(html, 'text/html');
      return [arquivo, pagina.querySelector('meta[name="robots"]')?.getAttribute('content')];
    }),
  );

it('R-02: a produção com o chat, a foto e o endereço sai sem noindex', () => {
  ligarChat(pasta);
  escrever(pasta, 'privado/foto.webp', 'uma foto de mentira');
  const { passou, saida } = rodar(pasta, BUILD, PRODUCAO);
  expect(passou, saida).toBe(true);
  expect(robots()).toEqual({ 'index.html': undefined, 'en/index.html': undefined });
});

it('R-03: o endereço do site chega às versões de idioma gravadas', () => {
  const { passou, saida } = rodar(pasta, BUILD, { SITE_URL: 'https://example.com' });
  expect(passou, saida).toBe(true);
  expect(readFileSync(join(pasta, 'dist/index.html'), 'utf8')).toContain(
    'href="https://example.com/en/"',
  );
});

it('R-02: a produção para sem o chat e não deixa dist/', () => {
  escrever(pasta, 'privado/foto.webp', 'uma foto de mentira');
  const { passou, saida } = rodar(pasta, BUILD, PRODUCAO);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('falta o chat');
  expect(saida).not.toContain('falta a foto');
});

it('R-02: a produção para sem a foto e não deixa dist/', () => {
  ligarChat(pasta);
  const { passou, saida } = rodar(pasta, BUILD, PRODUCAO);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('falta a foto');
  expect(saida).not.toContain('falta o chat');
});

it('R-02: a produção para sem SITE_URL e não deixa dist/', () => {
  ligarChat(pasta);
  escrever(pasta, 'privado/foto.webp', 'uma foto de mentira');
  const { passou, saida } = rodar(pasta, BUILD, { AMBIENTE: 'producao' });
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('falta o endereço do site');
});

it('R-02: um AMBIENTE desconhecido para o build', () => {
  const { passou, saida } = rodar(pasta, BUILD, { AMBIENTE: 'production' });
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('AMBIENTE desconhecido: "production"');
});

it('um build que falha no meio não deixa dist/ nem o gerador', () => {
  escrever(
    pasta,
    'src/paginas/Inicio.tsx',
    "export function Inicio(): never { throw new Error('quebrou de propósito'); }",
  );
  const { passou, saida } = rodar(pasta, BUILD);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('quebrou de propósito');
  expect(existsSync(join(pasta, 'dist-ssr'))).toBe(false);
});

it('npm run build com erro de tipo não deixa o dist/ anterior', () => {
  escrever(pasta, 'src/erro.ts', "export const numero: number = 'texto';");
  const { passou, saida } = rodar(pasta, ['npm', 'run', 'build']);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('src/erro.ts');
});

it('recusa uma pasta de saída que já existe e não a apaga', () => {
  escrever(pasta, 'outra/arquivo.txt', 'de quem usa');
  const { passou, saida } = rodar(pasta, [...BUILD, 'outra']);
  expect(passou).toBe(false);
  expect(saida).toContain('já existe');
  expect(readFileSync(join(pasta, 'outra/arquivo.txt'), 'utf8')).toBe('de quem usa');
});
