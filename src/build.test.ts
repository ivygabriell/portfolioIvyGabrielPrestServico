// @vitest-environment jsdom
// O npm run build de verdade, do comando aos arquivos em dist/.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { emLinha, versao } from './ler-pagina';

beforeAll(() => {
  execFileSync(process.execPath, ['scripts/build.mjs'], { stdio: 'pipe' });
}, 60_000);

const lerPagina = (arquivo: string) =>
  new DOMParser().parseFromString(readFileSync(arquivo, 'utf8'), 'text/html');

/** O caminho em dist/ do script que a página carrega. */
function scriptDe(arquivo: string): string {
  const src = lerPagina(arquivo).querySelector('script')?.getAttribute('src');
  if (!src) throw new Error(`${arquivo} não carrega nenhum script`);
  return `dist${src}`;
}

it('R-03: grava a página em português em dist/index.html', () => {
  expect(readFileSync('dist/index.html', 'utf8')).toMatch(/^<!DOCTYPE html><html lang="pt-BR">/);
});

it('R-03: grava a página em inglês em dist/en/index.html', () => {
  expect(readFileSync('dist/en/index.html', 'utf8')).toMatch(/^<!DOCTYPE html><html lang="en">/);
});

it('R-03: as duas versões gravadas em dist/index.html apontam para os idiomas certos', () => {
  const pagina = lerPagina('dist/index.html');
  expect([versao(pagina, 'pt-BR'), versao(pagina, 'en')]).toEqual(['/', '/en/']);
});

it('R-03: as duas versões gravadas em dist/en/index.html apontam para os idiomas certos', () => {
  const pagina = lerPagina('dist/en/index.html');
  expect([versao(pagina, 'pt-BR'), versao(pagina, 'en')]).toEqual(['/', '/en/']);
});

it('dist/index.html não traz nada em linha', () => {
  expect(emLinha(lerPagina('dist/index.html'))).toEqual([]);
});

it('dist/en/index.html não traz nada em linha', () => {
  expect(emLinha(lerPagina('dist/en/index.html'))).toEqual([]);
});

// Os scripts do Vite usam import: sem type="module", o navegador os recusa.
it('a página em português carrega o script como módulo', () => {
  expect(lerPagina('dist/index.html').querySelector('script')?.type).toBe('module');
});

it('a página em inglês carrega o script como módulo', () => {
  expect(lerPagina('dist/en/index.html').querySelector('script')?.type).toBe('module');
});

it('o script da página em português existe e só traz os textos em português', () => {
  const script = readFileSync(scriptDe('dist/index.html'), 'utf8');
  expect(script).toContain('da sua empresa');
  expect(script).not.toContain('your company');
});

it('o script da página em inglês existe e só traz os textos em inglês', () => {
  const script = readFileSync(scriptDe('dist/en/index.html'), 'utf8');
  expect(script).toContain('your company');
  expect(script).not.toContain('da sua empresa');
});

it('não deixa o gerador, que é código de servidor, no computador', () => {
  expect(existsSync('dist-ssr')).toBe(false);
});
