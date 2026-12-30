// O CI divide os testes de tela em partes: aqui se prova que um teste perdido entre elas acusa.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const PROJETOS = ['celular', 'desktop'];

/**
 * Um relatório JSON do Playwright, a partir de [projeto, título, status]. Como no de verdade, um spec
 * junta os testes de todos os projetos e guarda o id do primeiro que rodou.
 */
const relatorio = (testes: string[][]) => ({
  config: { projects: PROJETOS.map((name) => ({ name })) },
  suites: [
    {
      title: 'menu.spec.ts',
      specs: [],
      suites: [
        {
          title: 'em /en/',
          specs: Object.entries(Object.groupBy(testes, ([, titulo]) => titulo ?? '')).map(
            ([title, doSpec = []]) => ({
              id: `id-${doSpec[0]?.[0]}-${title}`,
              title,
              file: 'menu.spec.ts',
              line: 7,
              column: 3,
              tests: doSpec.map(([projectName, , status]) => ({
                projectName,
                results: status ? [{ status }] : [],
              })),
            }),
          ),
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
  ['celular', 'abre'],
  ['desktop', 'abre'],
];

it('passa quando cada teste da lista rodou uma vez, e mostra a soma', () => {
  const { codigo, saida } = somar(LISTA, [
    ['celular', 'abre', 'passed'],
    ['desktop', 'abre', 'passed'],
  ]);
  expect(saida).toContain('desktop: 1 de 1');
  expect(codigo).toBe(0);
});

it('falha quando falta o teste de uma parte', () => {
  const { codigo, saida } = somar(LISTA, [['celular', 'abre', 'passed']]);
  expect(saida).toContain('não rodou: desktop, menu.spec.ts:7:3 › em /en/ › abre');
  expect(codigo).toBe(1);
});

it('quando falta o primeiro projeto, acusa só o que não rodou', () => {
  const { codigo, saida } = somar(LISTA, [['desktop', 'abre', 'passed']]);
  expect(saida).toContain('não rodou: celular, menu.spec.ts:7:3 › em /en/ › abre');
  expect(saida.match(/Falhou:/g)).toHaveLength(1);
  expect(codigo).toBe(1);
});

it('falha quando rodou um teste de outro navegador, fora da lista', () => {
  const { codigo, saida } = somar(LISTA, [
    ['celular', 'abre', 'passed'],
    ['desktop', 'abre', 'passed'],
    ['firefox-desktop', 'abre', 'passed'],
  ]);
  expect(saida).toContain('fora da lista ou repetido: firefox-desktop, menu.spec.ts:7:3');
  expect(codigo).toBe(1);
});

it('falha quando o teste foi pulado', () => {
  const { codigo, saida } = somar(LISTA, [
    ['celular', 'abre', 'passed'],
    ['desktop', 'abre', 'skipped'],
  ]);
  expect(saida).toContain('não rodou: desktop, menu.spec.ts:7:3 › em /en/ › abre');
  expect(codigo).toBe(1);
});

it('falha quando o mesmo teste rodou em duas partes', () => {
  const { codigo, saida } = somar(LISTA, [
    ['celular', 'abre', 'passed'],
    ['desktop', 'abre', 'passed'],
    ['desktop', 'abre', 'passed'],
  ]);
  expect(saida).toContain('fora da lista ou repetido: desktop, menu.spec.ts:7:3 › em /en/ › abre');
  expect(codigo).toBe(1);
});

it('falha quando um tamanho não tem nenhum teste, nem na lista', () => {
  const { codigo, saida } = somar([['celular', 'abre']], [['celular', 'abre', 'passed']]);
  expect(saida).toContain('desktop não tem nenhum teste');
  expect(codigo).toBe(1);
});

it('lê a lista de verdade do Playwright, e acusa se nada rodou', () => {
  const lista = execFileSync('npx', ['playwright', 'test', '--list', '--reporter=json'], {
    encoding: 'utf8',
    env: { ...process.env, TELA_MOTOR: 'chromium' },
    // A lista cresce a cada teste, e o padrão do Node para em 1 MB.
    maxBuffer: 16 * 1024 * 1024,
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
