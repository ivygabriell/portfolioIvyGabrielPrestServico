// Meta "Teste pulado, isolado ou verificação silenciada: zero", num repositório temporário. As
// marcas são montadas aos pedaços para este arquivo não ser acusado.
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { criarRepositorio, type Repositorio } from '../dados-privados/repositorio';

const PULADO = ['it', "skip('x')"].join('.');
const IGNORADO = ['@ts', 'ignore'].join('-');

let repo: Repositorio;
beforeEach(() => {
  repo = criarRepositorio();
});
afterEach(() => repo.apagar());

const conferir = () => repo.rodar(process.execPath, [resolve('scripts/silenciados.mjs')]);
const excecoes = (...linhas: string[]) =>
  repo.escrever(
    'CONSTRAINTS.md',
    ['## Exceções', '', '| Arquivo | Marca | Motivo |', '|---|---|---|', ...linhas].join('\n'),
  );

it.each([
  ['src/a.test.ts', PULADO, 'skip'],
  ['src/a.test.ts', ['it', "only('x')"].join('.'), 'only'],
  ['src/a.test.ts', ['it', "todo('x')"].join('.'), 'todo'],
  ['src/a.test.ts', ['it', "skipIf(true)('x')"].join('.'), 'skipIf'],
  ['src/a.test.ts', `it['${'skip'}']('x')`, 'skip'],
  ['src/a.test.ts', `it('x', { ${'skip'}: true })`, 'skip'],
  ['src/a.test.ts', `const { ${'only'} } = it`, 'only'],
  ['tests/tela/a.spec.ts', ['test', "fixme('x')"].join('.'), 'fixme'],
  ['src/a.ts', `// ${IGNORADO}`, IGNORADO],
  ['src/a.ts', `// ${['@ts', 'expect-error'].join('-')} motivo`, '@ts'],
  ['src/a.ts', `// ${['@ts', 'nocheck'].join('-')}`, '@ts'],
  ['scripts/a.mjs', `/* ${['eslint', 'disable'].join('-')} */`, 'eslint'],
  ['scripts/a.mjs', `/* ${'eslint'} no-debugger: 0 */`, '/* eslint'],
  ['src/a.css', `/* ${['prettier', 'ignore'].join('-')} */`, 'prettier'],
  ['src/a.ts', `/* ${'v8'} ignore next */`, 'v8'],
])('acusa em %s: %s', (arquivo, linha, marca) => {
  repo.escrever(arquivo, `\n${linha}\n`);
  const { codigo, saida } = conferir();
  expect(saida).toContain(`${arquivo}:2: ${marca}`);
  expect(codigo).toBe(1);
});

it('acusa a opção que está numa linha só dela', () => {
  repo.escrever('src/a.test.ts', `it('x', {\n  ${'skip'}: true,\n}, () => {});\n`);
  const { codigo, saida } = conferir();
  expect(saida).toContain('src/a.test.ts:2: skip');
  expect(codigo).toBe(1);
});

it('aceita um código sem marca nenhuma, com "todo" e "only" em texto', () => {
  repo.escrever('src/a.test.ts', "// Todo teste, todo dia.\nit('usa --only-shell', () => {});\n");
  expect(conferir()).toMatchObject({ codigo: 0 });
});

it('aceita a marca que tem uma exceção com motivo', () => {
  repo.escrever('src/a.ts', `// ${IGNORADO}\n`);
  excecoes(`| \`src/a.ts\` | \`${IGNORADO}\` | o tipo da biblioteca está errado |`);
  expect(conferir()).toMatchObject({ codigo: 0 });
});

it('recusa uma exceção sem motivo', () => {
  repo.escrever('src/a.ts', `// ${IGNORADO}\n`);
  excecoes(`| \`src/a.ts\` | \`${IGNORADO}\` | |`);
  const { codigo, saida } = conferir();
  expect(saida).toContain('exceção sem motivo: src/a.ts');
  expect(codigo).toBe(1);
});

it('uma exceção vale para uma marca só, não para o arquivo inteiro', () => {
  repo.escrever('src/a.ts', `// ${IGNORADO}\n// ${IGNORADO}\n`);
  excecoes(`| \`src/a.ts\` | \`${IGNORADO}\` | motivo |`);
  const { codigo, saida } = conferir();
  expect(saida).toContain('src/a.ts:2');
  expect(codigo).toBe(1);
});

it('acusa a exceção que sobrou depois de a marca sair', () => {
  excecoes(`| \`src/a.ts\` | \`${IGNORADO}\` | motivo |`);
  repo.escrever('src/a.ts', 'export {};\n');
  const { codigo, saida } = conferir();
  expect(saida).toContain('exceção sem uso: src/a.ts');
  expect(codigo).toBe(1);
});

it('falha quando não há código para conferir', () => {
  const { codigo, saida } = conferir();
  expect(saida).toContain('nenhum arquivo de código');
  expect(codigo).not.toBe(0);
});
