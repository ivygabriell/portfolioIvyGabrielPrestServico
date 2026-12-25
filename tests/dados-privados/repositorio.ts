// Um repositório temporário por teste, isolado da configuração do Git de quem roda.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const VERIFICACAO = resolve('scripts/dados-privados.mjs');
export const LISTA = 'scripts/binarios-conhecidos.txt';

// Casos falsos, montados aqui para este arquivo não disparar a verificação. O número é de zeros,
// o domínio .internal é reservado e a chave só tem a forma de um token: nunca foi emitida.
export const EMAIL = ['pessoa', 'provedor.internal'].join('@');
export const TELEFONE = ['(11) 9', '0000', '-0000'].join('');
export const CHAVE = ['ghp', 'x7Kq2Zt9Wm4Rb8Nc3Vf6Hj1Lp5Ds0GyTaQeU'].join('_');
export const PNG = Buffer.from('\x89PNG\r\n\x1a\n\0imagem', 'latin1');
export const linhaDaLista = (bytes: Buffer, caminho: string) =>
  `${createHash('sha256').update(bytes).digest('hex')}  ${caminho}\n`;

// Sem as variáveis GIT_*, o teste nunca alcança o repositório de verdade, nem dentro de um gancho.
// Sem as do CI e sem a pasta de configuração da pessoa, o resultado não depende de quem roda.
const AMBIENTE = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(
      ([nome]) => !/^(?:GIT_|BASE_DOS_COMMITS$|BASE_DO_DIFF$)/.test(nome),
    ),
  ),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  XDG_CONFIG_HOME: '/dev/null',
};
const PESSOA = '1+pessoa@users.noreply.github.com';

export function criarRepositorio() {
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), 'dados-privados-')));

  const rodar = (
    comando: string,
    args: string[],
    extra: Record<string, string> = {},
    cwd = pasta,
  ) => {
    const r = spawnSync(comando, args, { cwd, env: { ...AMBIENTE, ...extra }, encoding: 'utf8' });
    if (r.error) throw r.error;
    return { codigo: r.status, saida: r.stdout + r.stderr };
  };
  const git = (...args: string[]) => {
    const { codigo, saida } = rodar('git', args);
    if (codigo !== 0) throw new Error(`git ${args[0]}: ${saida}`);
    return saida.trim();
  };
  const escrever = (caminho: string, conteudo: string | Buffer) => {
    mkdirSync(dirname(join(pasta, caminho)), { recursive: true });
    writeFileSync(join(pasta, caminho), conteudo);
  };
  const commit = (mensagem: string) => {
    git('add', '--all', '--force');
    git('commit', '--quiet', '--allow-empty', '-m', mensagem);
    return git('rev-parse', '--short=7', 'HEAD');
  };

  git('init', '--quiet', '-b', 'main');
  git('config', 'user.name', 'Pessoa');
  git('config', 'user.email', PESSOA);
  escrever('leia.md', 'um texto limpo\n');
  commit('começo');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git('switch', '--quiet', '-c', 'tarefa');

  return {
    pasta,
    rodar,
    git,
    escrever,
    commit,
    verificar: (extra?: Record<string, string>, subpasta = '.') =>
      rodar(process.execPath, [VERIFICACAO], extra, join(pasta, subpasta)),
    apagar: () => rmSync(pasta, { recursive: true, force: true }),
  };
}

export type Repositorio = ReturnType<typeof criarRepositorio>;
