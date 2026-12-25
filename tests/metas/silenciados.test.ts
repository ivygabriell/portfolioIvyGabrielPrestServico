// Meta "Teste pulado, isolado ou verificação silenciada: zero", num repositório temporário. As
// marcas em comentário são montadas aos pedaços para este arquivo não ser acusado.
import { rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { criarRepositorio, type Repositorio } from '../dados-privados/repositorio';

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

const silencia = (ferramenta: string, resto: string) => `${ferramenta}${resto}`;
const ACUSADOS: [string, string, string][] = [
  ['ponto.test.ts', "it.skip('x', () => {});", 'skip'],
  ['only.test.ts', "it.only('x', () => {});", 'only'],
  ['todo.test.ts', "it.todo('x');", 'todo'],
  ['skip-if.test.ts', "it.skipIf(true)('x', () => {});", 'skipIf'],
  ['run-if.test.ts', "it.runIf(false)('x', () => {});", 'runIf'],
  ['fixme.spec.ts', "test.fixme('x', () => {});", 'fixme'],
  ['contexto.test.tsx', "it('x', (contexto) => contexto.skip());", 'skip'],
  ['colchete.test.ts', "it['skip']('x', () => {});", 'skip'],
  ['opcao.test.ts', "it('x', { skip: true }, () => {});", 'skip'],
  ['opcao-todo.test.ts', "it('x', { todo: true }, () => {});", 'todo'],
  ['opcao-fixme.test.ts', "it('x', { fixme: true }, () => {});", 'fixme'],
  ['aspas.test.ts', "it('x', { 'skip': true }, () => {});", 'skip'],
  ['calculada.test.ts', "it('x', { ['skip']: true }, () => {});", 'skip'],
  ['comentario.test.ts', "it('x', { /* porque sim */ skip: true }, () => {});", 'skip'],
  ['desmonta.test.ts', 'const { only } = it;', 'only'],
  ['renomeia.test.ts', 'const { skip: depois } = it;', 'skip'],
  ['tests/apoio.ts', 'export const pular = it.skip;', 'skip'],
  ['ignore.ts', `// ${IGNORADO}`, IGNORADO],
  ['expect.ts', silencia('// @ts', '-expect-error motivo'), silencia('@ts', '-expect-error')],
  ['nocheck.ts', silencia('// @ts', '-nocheck'), silencia('@ts', '-nocheck')],
  ['eslint.mjs', silencia('/* eslint', '-disable */'), silencia('eslint', '-disable')],
  ['regra.mjs', silencia('/* eslint', ' no-debugger: 0 */'), silencia('/* eslint', '')],
  ['estilo.css', silencia('/* prettier', '-ignore */'), silencia('prettier', '-ignore')],
  ['pagina.html', silencia('<!-- prettier', '-ignore -->'), silencia('prettier', '-ignore')],
  ['fluxo.yml', silencia('# prettier', '-ignore'), silencia('prettier', '-ignore')],
  ['dados.json', silencia('// prettier', '-ignore'), silencia('prettier', '-ignore')],
  ['v8.ts', silencia('/* v8', ' ignore next */'), silencia('v8', ' ignore')],
  ['c8.ts', silencia('/* c8', ' ignore next */'), silencia('c8', ' ignore')],
  ['istanbul.ts', silencia('/* istanbul', ' ignore next */'), silencia('istanbul', ' ignore')],
  ['node.ts', silencia('/* node:coverage', ' ignore */'), silencia('node:coverage', ' ignore')],
  ['espacos.ts', silencia('/* v8', '  ignore next */'), silencia('v8', '  ignore')],
];

// Todos os casos numa execução só: cada um tem o próprio arquivo.
describe('acusa', () => {
  let saida: string;
  beforeAll(() => {
    const todos = criarRepositorio();
    for (const [arquivo, linha] of ACUSADOS) todos.escrever(arquivo, `\n${linha}\n`);
    ({ saida } = todos.rodar(process.execPath, [resolve('scripts/silenciados.mjs')]));
    todos.apagar();
  });

  it.each(ACUSADOS)('%s: %s', (arquivo, _linha, marca) => {
    expect(saida.split('\n')).toContain(`  ${arquivo}:2: ${marca}`);
  });
});

it('acusa com código 1 e aponta a linha da opção que vem depois de um comentário', () => {
  repo.escrever('a.test.ts', "it('x', {\n  // porque sim\n  skip: true,\n}, () => {});\n");
  const { codigo, saida } = conferir();
  expect(saida).toContain('a.test.ts:3: skip');
  expect(codigo).toBe(1);
});

it.each([
  ['uma classe num seletor', "document.querySelector('.skip-link, .only');"],
  ['uma lista de palavras', "const palavras = ['only', 'x', 'todo dia'];"],
  ['uma lista de uma palavra só', "const palavras = ['todo'];"],
  ['um comentário', '// Todo teste, todo, dia: { skip: true } e it.only'],
  ['uma frase num texto', "it('aceita um, todo, outro e { skip: true }', () => {});"],
])('não confunde %s com um teste pulado', (_, linha) => {
  repo.escrever('a.test.ts', `${linha}\n`);
  expect(conferir()).toMatchObject({ codigo: 0 });
});

it('não procura teste pulado fora dos testes', () => {
  repo.escrever('src/a.ts', 'export const pula = { skip: true };\n');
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

it('uma exceção com outra marca não vale', () => {
  repo.escrever('src/a.ts', `// ${IGNORADO}\n`);
  excecoes('| `src/a.ts` | `skip` | motivo |');
  const { codigo, saida } = conferir();
  expect(saida).toContain(`src/a.ts:1: ${IGNORADO}`);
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

it('falha, e diz que foi o Git, fora de um repositório', () => {
  repo.escrever('src/a.ts', 'export {};\n');
  rmSync(join(repo.pasta, '.git'), { recursive: true });
  const { codigo, saida } = conferir();
  expect(saida).toContain('git ls-files');
  expect(codigo).not.toBe(0);
});
