// Meta "Cobertura das linhas novas: 80%". A conta, com um relatório de mentira num repositório
// temporário; e, no fim, o comando inteiro, com o Vitest de verdade.
import { cpSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { criarRepositorio, type Repositorio } from '../dados-privados/repositorio';

let repo: Repositorio;
beforeEach(() => {
  repo = criarRepositorio();
});
afterEach(() => repo.apagar());

const conferir = (extra?: Record<string, string>) =>
  repo.rodar(process.execPath, [resolve('scripts/cobertura.mjs')], extra);

/** Um arquivo com uma linha por item: quantas vezes cada uma rodou. */
function arquivo(caminho: string, execucoes: number[]) {
  repo.escrever(caminho, execucoes.map((_, i) => `linha(${i});\n`).join(''));
  const linhas = execucoes.map((vezes, i) => `DA:${i + 1},${vezes}`);
  return ['TN:', `SF:${caminho}`, ...linhas, 'end_of_record', ''].join('\n');
}
const lcov = (...partes: string[]) => repo.escrever('coverage/lcov.info', partes.join(''));

it('passa com 80% das linhas novas cobertas', () => {
  lcov(arquivo('src/a.ts', [1, 1, 1, 1, 0]));
  repo.commit('novo');
  const { codigo, saida } = conferir();
  expect(saida).toContain('4 de 5');
  expect(codigo).toBe(0);
});

it('falha com menos de 80% e diz as linhas', () => {
  lcov(arquivo('src/a.ts', [1, 1, 1, 0, 0]));
  repo.commit('novo');
  const { codigo, saida } = conferir();
  expect(saida).toContain('src/a.ts: 4, 5');
  expect(codigo).toBe(1);
});

it('falha com 79%', () => {
  lcov(arquivo('src/a.ts', [...Array<number>(79).fill(1), ...Array<number>(21).fill(0)]));
  const { codigo, saida } = conferir();
  expect(saida).toContain('79 de 100');
  expect(codigo).toBe(1);
});

it('conta o arquivo com espaço no nome', () => {
  lcov(arquivo('src/com espaço.ts', [0]));
  repo.commit('novo');
  const { codigo, saida } = conferir();
  expect(saida).toContain('src/com espaço.ts: 1');
  expect(codigo).toBe(1);
});

it('não cobra o que a main tirou depois da separação', () => {
  const antigo = arquivo('src/a.ts', [0, 0]);
  repo.commit('antigo');
  repo.git('switch', '--quiet', '-c', 'outra');
  repo.git('rm', '--quiet', 'src/a.ts');
  repo.commit('tira');
  repo.git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  repo.git('switch', '--quiet', 'tarefa');
  lcov(antigo);
  const { codigo, saida } = conferir();
  expect(saida).toContain('0 de 0');
  expect(codigo).toBe(0);
});

it('conta o arquivo que ainda não entrou no Git', () => {
  lcov(arquivo('src/a.tsx', [0]));
  expect(conferir().codigo).toBe(1);
});

it('não cobra a linha antiga sem cobertura', () => {
  arquivo('src/a.ts', [0, 0, 0]);
  repo.commit('antigo');
  repo.git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  lcov(arquivo('src/a.ts', [0, 0, 0, 1]));
  repo.commit('novo');
  const { codigo, saida } = conferir();
  expect(saida).toContain('1 de 1');
  expect(codigo).toBe(0);
});

it('usa a base de BASE_DO_DIFF', () => {
  lcov(arquivo('src/a.ts', [0]));
  repo.commit('novo');
  expect(conferir({ BASE_DO_DIFF: 'HEAD' }).codigo).toBe(0);
});

// Na main, o CI define BASE_DO_DIFF com um commit que não existe no repositório temporário.
it('o repositório temporário não herda a base de quem roda os testes', async () => {
  vi.stubEnv('BASE_DO_DIFF', 'nao-existe');
  vi.resetModules();
  const apoio = await import('../dados-privados/repositorio');
  vi.unstubAllEnvs();
  const outro = apoio.criarRepositorio();
  outro.escrever('coverage/lcov.info', '');
  const { codigo, saida } = outro.rodar(process.execPath, [resolve('scripts/cobertura.mjs')]);
  outro.apagar();
  expect(codigo, saida).toBe(0);
});

it('falha se um arquivo novo não está no relatório', () => {
  arquivo('src/a.ts', [1]);
  lcov();
  const { codigo, saida } = conferir();
  expect(saida).toContain('src/a.ts não está no relatório');
  expect(codigo).not.toBe(0);
});

it('falha sem o relatório', () => {
  expect(conferir().codigo).not.toBe(0);
});

it('falha se a base não existe', () => {
  lcov();
  expect(conferir({ BASE_DO_DIFF: 'nao-existe' }).codigo).not.toBe(0);
});

it('npm run check:cobertura: o arquivo novo que nenhum teste importa conta como não coberto', () => {
  for (const nome of ['scripts', 'package.json', 'vite.config.ts'])
    cpSync(nome, join(repo.pasta, nome), { recursive: true });
  symlinkSync(resolve('node_modules'), join(repo.pasta, 'node_modules'));
  repo.escrever('src/so-tipos.ts', 'export interface Coisa {\n  nome: string;\n}\n');
  repo.escrever('src/esquecido.ts', 'export function dobra(n: number) {\n  return n * 2;\n}\n');
  repo.escrever('src/Esquecido.tsx', 'export function Esquecido() {\n  return <p>oi</p>;\n}\n');
  repo.escrever('src/a.test.ts', "import { it } from 'vitest';\nit('passa', () => {});\n");
  const { codigo, saida } = repo.rodar('npm', ['run', 'check:cobertura']);
  expect(saida).toContain('src/esquecido.ts: ');
  expect(saida).toContain('src/Esquecido.tsx: ');
  expect(saida).not.toContain('so-tipos');
  expect(codigo).toBe(1);
});
