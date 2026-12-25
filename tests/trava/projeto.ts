// Apoio: uma cópia do projeto numa pasta temporária, para o build rodar sem tocar o dist/ nem o
// privado/ de verdade. A trava não tem atalho para teste: aqui se muda o arquivo, como na vida real.
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

/** O caminho da cópia. Quem chama apaga. */
export function copiarProjeto(): string {
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), 'site-build-')));
  for (const nome of [
    'src',
    'scripts',
    'public',
    'package.json',
    'tsconfig.json',
    'vite.config.ts',
  ])
    cpSync(nome, join(pasta, nome), { recursive: true });
  symlinkSync(resolve('node_modules'), join(pasta, 'node_modules'), 'dir');
  return pasta;
}

export function escrever(pasta: string, arquivo: string, conteudo: string) {
  mkdirSync(dirname(join(pasta, arquivo)), { recursive: true });
  writeFileSync(join(pasta, arquivo), conteudo);
}

/** Troca a ação do botão "Pedir orçamento", como o chat fará. */
export function ligarChat(pasta: string) {
  const original = readFileSync(join(pasta, 'src/orcamento.ts'), 'utf8');
  escrever(pasta, 'src/orcamento.ts', original.replace("= 'aviso'", "= 'chat'"));
}

/** Roda o comando na pasta, sem herdar AMBIENTE nem SITE_URL de quem roda os testes. */
export function rodar(
  pasta: string,
  [comando = '', ...argumentos]: string[],
  ambiente: { AMBIENTE?: string; SITE_URL?: string } = {},
) {
  const env = { ...process.env, AMBIENTE: undefined, SITE_URL: undefined, ...ambiente };
  const { status, stdout, stderr } = spawnSync(comando, argumentos, {
    cwd: pasta,
    env,
    encoding: 'utf8',
  });
  return { passou: status === 0, saida: stdout + stderr };
}
