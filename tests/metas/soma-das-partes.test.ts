// O CI divide os testes de tela em partes: aqui se prova que um teste perdido entre elas acusa.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const PROJETOS = ['celular', 'desktop'];

/** Um relatório JSON do Playwright com os testes pedidos, no formato [projeto, id, status]. */
const relatorio = (testes: string[][]) => ({
  config: { projects: PROJETOS.map((name) => ({ name })) },
  suites: [
    {
      specs: [],
      suites: [
        {
          specs: testes.map(([projectName, id, status]) => ({
            id,
            title: `teste ${id}`,
            tests: [{ projectName, results: status ? [{ status }] : [] }],
          })),
        },
      ],
    },
  ],
});

function somar(todos: string[][], rodaram: string[][]) {
  const pasta = mkdtempSync(join(tmpdir(), 'partes-'));
  const lista = join(pasta, 'todos.json');
  const juntos = join(pasta, 'rodaram.json');
  writeFileSync(lista, JSON.stringify(relatorio(todos)));
  writeFileSync(juntos, JSON.stringify(relatorio(rodaram)));
  const { status, stdout, stderr } = spawnSync(
    'node',
    ['tests/metas/soma-das-partes.ts', lista, juntos],
    { encoding: 'utf8' },
  );
  return { codigo: status, saida: stdout + stderr };
}

const LISTA = [
  ['celular', 'a'],
  ['desktop', 'a'],
];

it('passa quando cada teste da lista rodou uma vez, e mostra a soma', () => {
  const { codigo, saida } = somar(LISTA, [
    ['celular', 'a', 'passed'],
    ['desktop', 'a', 'passed'],
  ]);
  expect(saida).toContain('desktop: 1 de 1');
  expect(codigo).toBe(0);
});

it('falha quando falta o teste de uma parte', () => {
  const { codigo, saida } = somar(LISTA, [['celular', 'a', 'passed']]);
  expect(saida).toContain('não rodou: desktop, teste a');
  expect(codigo).toBe(1);
});

it('falha quando o teste foi pulado', () => {
  const { codigo, saida } = somar(LISTA, [
    ['celular', 'a', 'passed'],
    ['desktop', 'a', 'skipped'],
  ]);
  expect(saida).toContain('não rodou: desktop, teste a');
  expect(codigo).toBe(1);
});

it('falha quando o mesmo teste rodou em duas partes', () => {
  const { codigo, saida } = somar(LISTA, [
    ['celular', 'a', 'passed'],
    ['desktop', 'a', 'passed'],
    ['desktop', 'a', 'passed'],
  ]);
  expect(saida).toContain('fora da lista ou repetido: desktop, teste a');
  expect(codigo).toBe(1);
});

it('falha quando um tamanho não tem nenhum teste, nem na lista', () => {
  const { codigo, saida } = somar([['celular', 'a']], [['celular', 'a', 'passed']]);
  expect(saida).toContain('desktop não tem nenhum teste');
  expect(codigo).toBe(1);
});

it('lê a lista de verdade do Playwright, e acusa se nada rodou', () => {
  const lista = execFileSync('npx', ['playwright', 'test', '--list', '--reporter=json'], {
    encoding: 'utf8',
    env: { ...process.env, TELA_MOTOR: 'chromium' },
  });
  const arquivo = join(mkdtempSync(join(tmpdir(), 'partes-')), 'todos.json');
  writeFileSync(arquivo, lista);
  const { status, stdout } = spawnSync(
    'node',
    ['tests/metas/soma-das-partes.ts', arquivo, arquivo],
    { encoding: 'utf8' },
  );
  expect(stdout).toMatch(/chromium-celular: 0 de [1-9]/);
  expect(status).toBe(1);
});
