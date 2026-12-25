// npm run check:tarefa junta as verificações do fim da tarefa e falha se qualquer uma falhar.
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { criarRepositorio, type Repositorio } from '../dados-privados/repositorio';

const PASSA = 'node -e 0';
const CERTOS = {
  'check:silenciados': PASSA,
  'check:tipos': PASSA,
  'check:lint': PASSA,
  'check:formato': PASSA,
  'check:privado': PASSA,
  'check:cobertura': 'node -e "console.log(\'rodou a cobertura\')"',
};

let repo: Repositorio;
beforeEach(() => {
  repo = criarRepositorio();
});
afterEach(() => repo.apagar());

function rodar(scripts: Record<string, string>) {
  repo.escrever('package.json', JSON.stringify({ scripts }));
  return repo.rodar(process.execPath, [resolve('scripts/tarefa.mjs')]);
}

it('passa quando todas passam, e diz o tempo', () => {
  const { codigo, saida } = rodar(CERTOS);
  expect(saida).toMatch(/Fim da tarefa: tudo certo em \d+ s/);
  expect(codigo).toBe(0);
});

it('falha e diz todas as que falharam, com a saída delas', () => {
  const errados = Object.keys(CERTOS).map((nome) => [
    nome,
    `node -e "console.error('motivo de ${nome}'); process.exit(1)"`,
  ]);
  const { codigo, saida } = rodar(Object.fromEntries(errados));
  expect(saida.match(/^motivo de .*/gm)).toHaveLength(6);
  expect(saida).toContain(`falhou: ${Object.keys(CERTOS).join(', ')}`);
  expect(codigo).toBe(1);
});

it('roda a cobertura mesmo quando uma verificação rápida falha', () => {
  const { saida } = rodar({ ...CERTOS, 'check:lint': 'node -e "process.exit(1)"' });
  expect(saida).toContain('rodou a cobertura');
});

it('falha quando falta uma verificação', () => {
  const semLint = Object.fromEntries(
    Object.entries(CERTOS).filter(([nome]) => nome !== 'check:lint'),
  );
  const { codigo, saida } = rodar(semLint);
  expect(saida).toContain('falhou: check:lint');
  expect(codigo).toBe(1);
});
