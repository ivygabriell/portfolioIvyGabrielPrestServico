// Piso do CONSTRAINTS.md: nenhum teste pulado ou isolado e nenhuma verificação silenciada sem uma
// exceção escrita. Procura no texto dos arquivos de código, versionados ou novos. Um teste marcado
// para falhar (fails, test.fail) roda, e por isso é aceito.
// Código 0: nada. 1: achou marca sem exceção, ou exceção sem uso ou sem motivo.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const CODIGO = /\.(?:[cm]?[jt]sx?|css|html|json|ya?ml)$/;
const DE_FORA = /^processo\/|^package-lock\.json$/;
const TESTE = /^tests\/|\.(?:test|spec)\.\w+$/;
// O [x] evita que este arquivo acuse a si mesmo. O comentário "eslint regra: 0" também desliga.
const SILENCIA =
  /eslint-[d]isable|\/\*\s*eslint(?=\s)|@ts-(?:[i]gnore|[e]xpect-error|[n]ocheck)|prettier-[i]gnore|(?:v8|c8|istanbul) [i]gnore/g;
// it.skip, it['skip'], { skip: true } e const { skip } = it.
const PULA =
  /(?<=\.|\[\s*['"`])(?:skip|skipIf|runIf|only|todo|fixme)\b|(?<=[{,]\s*)(?:skip|only|todo|fixme)(?=\s*[,}:])/g;

/** @param {string} arquivo */
function marcasDe(arquivo) {
  const padroes = TESTE.test(arquivo) ? [SILENCIA, PULA] : [SILENCIA];
  const texto = readFileSync(arquivo, 'utf8');
  return padroes.flatMap((padrao) =>
    [...texto.matchAll(padrao)].map(({ 0: marca, index }) => ({
      arquivo,
      linha: texto.slice(0, index).split('\n').length,
      marca,
    })),
  );
}

/** As linhas da tabela "Exceções" do CONSTRAINTS.md. Cada uma vale para uma marca. */
function lerExcecoes() {
  const metas = existsSync('CONSTRAINTS.md') ? readFileSync('CONSTRAINTS.md', 'utf8') : '';
  const secao = metas.split(/^## /m).find((parte) => parte.startsWith('Exceções')) ?? '';
  return secao
    .split('\n')
    .filter((linha) => linha.startsWith('|'))
    .slice(2) // o cabeçalho e o traço
    .map((linha) => {
      const [, arquivo = '', marca = '', motivo = ''] = linha
        .split('|')
        .map((celula) => celula.trim().replaceAll('`', ''));
      return { arquivo, marca, motivo };
    });
}

const { stdout } = spawnSync('git', ['ls-files', '-z', '-co', '--exclude-standard'], {
  encoding: 'utf8',
});
const arquivos = [...new Set((stdout ?? '').split('\0'))].filter(
  (arquivo) => CODIGO.test(arquivo) && !DE_FORA.test(arquivo) && existsSync(arquivo),
);
if (arquivos.length === 0) throw new Error('nenhum arquivo de código para conferir.');

const excecoes = lerExcecoes();
const problemas = excecoes
  .filter(({ motivo }) => !motivo)
  .map(({ arquivo }) => `exceção sem motivo: ${arquivo}`);
for (const { arquivo, linha, marca } of arquivos.flatMap(marcasDe)) {
  const uso = excecoes.findIndex((e) => e.arquivo === arquivo && e.marca === marca);
  if (uso === -1) problemas.push(`${arquivo}:${linha}: ${marca}`);
  else excecoes.splice(uso, 1);
}
problemas.push(...excecoes.map(({ arquivo }) => `exceção sem uso: ${arquivo}`));

if (problemas.length > 0) {
  console.error(`Teste pulado ou verificação silenciada:\n  ${problemas.join('\n  ')}`);
  process.exitCode = 1;
} else console.log(`Nada pulado nem silenciado em ${arquivos.length} arquivo(s).`);
