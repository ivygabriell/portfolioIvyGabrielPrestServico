// Meta "Tipos, lint e formato: zero erros": os comandos de verdade, numa cópia do projeto com um
// arquivo errado de propósito.
import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { copiarProjeto, escrever, rodar } from '../trava/projeto';

let pasta: string;
beforeAll(() => {
  pasta = copiarProjeto();
  for (const nome of ['eslint.config.js', '.prettierrc.json', '.prettierignore'])
    cpSync(nome, join(pasta, nome));
  escrever(pasta, 'src/tipo.ts', "export const numero: number = 'texto';\n");
  escrever(pasta, 'src/lint.ts', 'export function vazia() {\n  debugger;\n}\n');
  escrever(pasta, 'src/formato.ts', 'export const a   =  1\n');
});
afterAll(() => rmSync(pasta, { recursive: true, force: true }));

// Lentos numa máquina ocupada: limite próprio.
it.each([
  ['check:tipos', 'src/tipo.ts'],
  ['check:lint', 'src/lint.ts'],
  ['check:formato', 'src/formato.ts'],
])('%s acusa só o erro dele, em %s', { timeout: 60_000 }, (comando, arquivo) => {
  const { passou, saida } = rodar(pasta, ['npm', 'run', comando]);
  expect(passou).toBe(false);
  expect(saida.match(/src\/(?:tipo|lint|formato)\.ts/g)).toEqual([arquivo]);
});
