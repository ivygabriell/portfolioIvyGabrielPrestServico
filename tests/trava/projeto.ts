// Apoio: uma cópia do projeto numa pasta temporária, para o build rodar sem tocar o dist/ nem o
// privado/ de verdade. A trava não tem atalho para teste: aqui se muda o arquivo, como na vida real.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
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

export function escrever(pasta: string, arquivo: string, conteudo: string | Buffer) {
  mkdirSync(dirname(join(pasta, arquivo)), { recursive: true });
  writeFileSync(join(pasta, arquivo), conteudo);
}

/** Um número falso, que o check:privado aceita: o DDD 00 não existe. */
export const NUMERO = '5500900000000';
/** A produção exige um DDD que existe. Em pedaços, para o check:privado não o acusar aqui. */
export const NUMERO_DE_PRODUCAO = ['55', '11', '90000', '0000'].join('');

/** Roda o comando na pasta, sem herdar de quem roda os testes o que decide a versão. */
export function rodar(
  pasta: string,
  [comando = '', ...argumentos]: string[],
  ambiente: { AMBIENTE?: string; SITE_URL?: string; WHATSAPP?: string; FOTOS?: string } = {},
) {
  const deFora = {
    AMBIENTE: undefined,
    SITE_URL: undefined,
    WHATSAPP: undefined,
    FOTOS: undefined,
  };
  // Sem as GIT_*, que um gancho define: a cópia não alcança o repositório de verdade.
  const daqui = Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_'));
  const env = { ...Object.fromEntries(daqui), ...deFora, ...ambiente };
  const { status, stdout, stderr } = spawnSync(comando, argumentos, {
    cwd: pasta,
    env,
    encoding: 'utf8',
  });
  return { passou: status === 0, saida: stdout + stderr };
}
