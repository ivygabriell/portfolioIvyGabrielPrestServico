// Piso do CONSTRAINTS.md: nenhum teste pulado ou isolado e nenhuma verificação silenciada sem uma
// exceção escrita, nos arquivos de código versionados ou novos. O comentário que silencia se procura
// no texto; o teste pulado, na árvore do código, que não confunde uma palavra num texto com uma
// chamada. Um teste marcado para falhar (fails, test.fail) roda, e por isso é aceito.
// Código 0: nada. 1: achou marca sem exceção, ou exceção sem uso ou sem motivo.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import ts from 'typescript';

const CODIGO = /\.(?:[cm]?[jt]sx?|css|html|json|ya?ml)$/;
const DE_FORA = /^processo\/|^package-lock\.json$/;
const TESTE = /(?:^tests\/.*|\.(?:test|spec))\.[cm]?[jt]sx?$/;
// O [x] evita que este arquivo acuse a si mesmo. O comentário "eslint regra: 0" também desliga.
const SILENCIA =
  /eslint-[d]isable|\/\*\s*eslint(?=\s)|@ts-(?:[i]gnore|[e]xpect-error|[n]ocheck)|prettier-[i]gnore|(?:v8|c8|istanbul|node:coverage)\s+[i]gnore/g;
const PULA = ['skip', 'skipIf', 'runIf', 'only', 'todo', 'fixme'];

/**
 * O nome usado em it.skip, it['skip'], { skip: true }, { skip } e const { skip } = it.
 * @param {ts.Node} no
 */
function nomeUsado(no) {
  if (ts.isPropertyAccessExpression(no)) return no.name;
  if (ts.isElementAccessExpression(no)) return no.argumentExpression;
  if (ts.isPropertyAssignment(no) || ts.isShorthandPropertyAssignment(no)) return no.name;
  if (ts.isComputedPropertyName(no)) return no.expression;
  if (ts.isBindingElement(no)) return no.propertyName ?? no.name;
  return undefined;
}

/** @param {string} arquivo @param {string} texto */
function puladosEm(arquivo, texto) {
  const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest);
  /** @type {{ marca: string, posicao: number }[]} */
  const achados = [];
  /** @param {ts.Node} no */
  const visitar = (no) => {
    const nome = nomeUsado(no);
    if (nome && (ts.isIdentifier(nome) || ts.isStringLiteralLike(nome)) && PULA.includes(nome.text))
      achados.push({ marca: nome.text, posicao: nome.getStart(fonte) });
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return achados;
}

/** @param {string} arquivo */
function marcasDe(arquivo) {
  const texto = readFileSync(arquivo, 'utf8');
  const silenciadas = [...texto.matchAll(SILENCIA)].map(({ 0: marca, index }) => ({
    marca,
    posicao: index,
  }));
  const pulados = TESTE.test(arquivo) ? puladosEm(arquivo, texto) : [];
  return [...silenciadas, ...pulados].map(({ marca, posicao }) => ({
    arquivo,
    linha: texto.slice(0, posicao).split('\n').length,
    marca,
  }));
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

const { status, stdout, stderr } = spawnSync(
  'git',
  ['ls-files', '-z', '-co', '--exclude-standard'],
  { encoding: 'utf8', maxBuffer: Infinity },
);
if (status !== 0) throw new Error(`git ls-files: ${stderr}`);
const arquivos = [...new Set(stdout.split('\0'))].filter(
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
