// Liga os ganchos versionados do Git (.githooks/) neste repositório. Roda no "prepare" do npm,
// depois de npm install e npm ci: https://docs.npmjs.com/cli/v11/using-npm/scripts
// Nunca faz a instalação falhar. Se já houver ganchos da pessoa, não mexe neles e avisa.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, realpathSync } from 'node:fs';

const GANCHOS = '.githooks';

/** @param {string[]} args @returns {string | null} a saída, ou null se o Git não respondeu */
function git(...args) {
  const { status, stdout } = spawnSync('git', args, { encoding: 'utf8' });
  return status === 0 ? stdout.trim() : null;
}

/** @param {string} motivo */
function avisar(motivo) {
  console.warn(
    `Aviso: ${motivo}; o envio NÃO está protegido contra dado privado. ` +
      `Chame ${GANCHOS}/pre-push do seu gancho pre-push, com os mesmos argumentos e a mesma entrada.`,
  );
}

function ligar() {
  // Sem Git, ou copiado para dentro de outro repositório: nada a ligar.
  const raiz = git('rev-parse', '--show-toplevel');
  if (raiz === null || realpathSync(raiz) !== realpathSync('.')) return;

  const atual = git('config', '--get', 'core.hooksPath');
  if (atual === GANCHOS) return;
  if (atual !== null) return avisar('já existe um core.hooksPath');

  // Ligar os daqui desligaria os que já estão na pasta padrão.
  const pasta = git('rev-parse', '--git-path', 'hooks') ?? '';
  const ativos = existsSync(pasta) ? readdirSync(pasta) : [];
  if (ativos.some((nome) => !nome.endsWith('.sample')))
    return avisar('já existem ganchos na pasta de ganchos do Git');

  if (git('config', '--local', 'core.hooksPath', GANCHOS) === null)
    avisar('não deu para gravar o core.hooksPath');
}

try {
  ligar();
} catch {
  avisar('erro inesperado ao ligar os ganchos');
}
