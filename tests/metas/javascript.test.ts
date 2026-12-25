// Meta "JavaScript na abertura: até 90 KB", cobrada pelo próprio build, numa cópia do projeto.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { copiarProjeto, escrever, rodar } from '../trava/projeto';

let pasta: string;
beforeEach(() => {
  pasta = copiarProjeto();
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

const construir = () => rodar(pasta, [process.execPath, 'scripts/build.mjs']);
function trocar(arquivo: string, de: string, para: string) {
  const antes = readFileSync(join(pasta, arquivo), 'utf8');
  expect(antes).toContain(de);
  escrever(pasta, arquivo, antes.replace(de, para));
}

it('o build com o React de desenvolvimento falha e não deixa dist/', () => {
  trocar('scripts/build.mjs', "NODE_ENV = 'production'", "NODE_ENV = 'development'");
  const { passou, saida } = construir();
  expect(saida).toMatch(/index\.html carrega \d+ bytes de JavaScript/);
  expect({ passou, dist: existsSync(join(pasta, 'dist')) }).toEqual({ passou: false, dist: false });
});

it('conta o modulepreload, e só o inglês passa do limite', () => {
  escrever(pasta, 'public/pesado.js', `// ${randomBytes(60_000).toString('base64')}`);
  trocar(
    'src/gerar.tsx',
    '      <MarcasDaVersao {...versao} />',
    '      <MarcasDaVersao {...versao} />\n      {textos.lang === \'en\' && <link rel="modulepreload" href="/pesado.js" />}',
  );
  const { passou, saida } = construir();
  expect(saida).toMatch(/en\/index\.html carrega \d+ bytes/);
  expect(passou).toBe(false);
});

it('diz quanto cada página carrega', () => {
  const { passou, saida } = construir();
  expect(passou, saida).toBe(true);
  expect(saida).toMatch(/^JavaScript de index\.html: [5-8]\d{4} de 90000 bytes$/m);
  expect(saida).toMatch(/^JavaScript de en\/index\.html: [5-8]\d{4} de 90000 bytes$/m);
});

it('conta o que o script importa, mesmo sem modulepreload', () => {
  trocar('scripts/build.mjs', 'return { arquivos, comuns,', 'return { arquivos, comuns: [],');
  expect(construir().saida).toMatch(/^JavaScript de index\.html: [5-8]\d{4} de 90000 bytes$/m);
});
