// O npm run build de verdade, do comando aos arquivos em dist/.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';

beforeAll(() => {
  execFileSync(process.execPath, ['scripts/build.mjs'], { stdio: 'pipe' });
}, 60_000);

/** O caminho em dist/ do script que a página carrega. */
function scriptDe(pagina: string): string {
  const src = /<script[^>]* src="([^"]+)"/.exec(readFileSync(pagina, 'utf8'))?.[1];
  if (src === undefined) throw new Error(`${pagina} não carrega nenhum script`);
  return `dist${src}`;
}

it('R-03: grava a página em português em dist/index.html', () => {
  expect(readFileSync('dist/index.html', 'utf8')).toMatch(/^<!DOCTYPE html><html lang="pt-BR">/);
});

it('R-03: grava a página em inglês em dist/en/index.html', () => {
  expect(readFileSync('dist/en/index.html', 'utf8')).toMatch(/^<!DOCTYPE html><html lang="en">/);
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
