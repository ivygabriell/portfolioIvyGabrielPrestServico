// Meta do CONSTRAINTS.md: 80% das linhas novas de src/ cobertas. Cruza o relatório do Vitest com o
// git diff contra a base (BASE_DO_DIFF ou origin/main), sem rodar os testes de novo.
//   npm run check:cobertura
// Código 0: passa. 1: abaixo do mínimo. Outro erro (sem base ou sem relatório) também falha.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const MINIMO = 80;
const MEDIDOS = [':(glob)src/**/*.ts', ':(glob)src/**/*.tsx', ':(exclude,glob)src/**/*.test.*'];

/** @param {string[]} args */
function git(...args) {
  const { status, stdout, stderr } = spawnSync('git', ['-c', 'core.quotePath=false', ...args], {
    encoding: 'utf8',
    maxBuffer: Infinity,
  });
  if (status !== 0) throw new Error(`git ${args[0]}: ${stderr}`);
  return stdout;
}

/** As linhas novas de cada arquivo, da separação da base até o que está no disco. */
function linhasNovas() {
  const base = process.env.BASE_DO_DIFF || 'origin/main';
  const opcoes = ['--unified=0', '--no-renames', '--no-ext-diff', '--no-color', '--text'];
  const diff = git('diff', ...opcoes, '--dst-prefix=b/', '--merge-base', base, '--', ...MEDIDOS);
  /** @type {Map<string, number[]>} */
  const novas = new Map();
  let arquivo = '';
  for (const linha of diff.split('\n')) {
    // O Git põe um tab depois do nome que tem espaço.
    arquivo = /^\+\+\+ b\/(.*?)\t?$/.exec(linha)?.[1] ?? arquivo;
    const [, inicio, total = '1'] = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(linha) ?? [];
    if (inicio === undefined) continue;
    const doTrecho = Array.from({ length: Number(total) }, (_, i) => Number(inicio) + i);
    novas.set(arquivo, [...(novas.get(arquivo) ?? []), ...doTrecho]);
  }
  // O arquivo que ainda não entrou no Git conta inteiro.
  const foraDoGit = git('ls-files', '-z', '--others', '--exclude-standard', '--', ...MEDIDOS);
  for (const novo of foraDoGit.split('\0').filter(Boolean))
    novas.set(
      novo,
      readFileSync(novo, 'utf8')
        .split('\n')
        .map((_, i) => i + 1),
    );
  return novas;
}

/** Quantas vezes cada linha rodou, por arquivo. */
function lerRelatorio() {
  /** @type {Map<string, Map<number, number>>} */
  const relatorio = new Map();
  for (const registro of readFileSync('coverage/lcov.info', 'utf8').split('end_of_record')) {
    const arquivo = /^SF:(.*)$/m.exec(registro)?.[1];
    if (arquivo === undefined) continue;
    const linhas = [...registro.matchAll(/^DA:(\d+),(\d+)/gm)];
    relatorio.set(arquivo, new Map(linhas.map(([, n, vezes]) => [Number(n), Number(vezes)])));
  }
  return relatorio;
}

const relatorio = lerRelatorio();
let total = 0;
let cobertas = 0;
const faltam = [];
for (const [arquivo, linhas] of linhasNovas()) {
  const execucoes = relatorio.get(arquivo);
  if (linhas.length > 0 && !execucoes) throw new Error(`${arquivo} não está no relatório.`);
  const medidas = linhas.filter((linha) => execucoes?.has(linha));
  const semTeste = medidas.filter((linha) => execucoes?.get(linha) === 0);
  total += medidas.length;
  cobertas += medidas.length - semTeste.length;
  if (semTeste.length > 0) faltam.push(`${arquivo}: ${semTeste.join(', ')}`);
}

const resumo = `Cobertura das linhas novas: ${cobertas} de ${total} (mínimo ${MINIMO}%).`;
if (cobertas * 100 >= total * MINIMO) console.log(resumo);
else {
  console.error(`${resumo} Sem teste:\n  ${faltam.join('\n  ')}`);
  process.exitCode = 1;
}
