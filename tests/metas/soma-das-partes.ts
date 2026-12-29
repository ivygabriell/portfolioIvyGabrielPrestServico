// Confere que as partes dos testes de tela, somadas, rodaram cada teste da lista uma vez.
// O merge-reports não acusa uma parte que falta, e o relator só vê uma parte por vez.
// Uso: node tests/metas/soma-das-partes.ts <lista.json> <rodaram.json>, os dois do relator json.
// https://playwright.dev/docs/test-sharding
import { readFileSync } from 'node:fs';

type Suite = {
  title: string;
  specs?: {
    title: string;
    file: string;
    line: number;
    column: number;
    tests: { projectName: string; results: { status: string }[] }[];
  }[];
  suites?: Suite[];
};
type Relatorio = { config: { projects: { name: string }[] }; suites: Suite[] };
type Teste = { projeto: string; nome: string; rodou: boolean };

const ler = (arquivo: string): Relatorio => JSON.parse(readFileSync(arquivo, 'utf8'));

/**
 * Os testes da suíte, com os títulos dos describe no nome. O nome faz as vezes do id: o relator json
 * junta os projetos num spec e guarda só o id do primeiro que rodou.
 */
const testesDe = ({ specs = [], suites = [] }: Suite, describes: string[] = []): Teste[] => [
  ...specs.flatMap(({ title, file, line, column, tests }) =>
    tests.map(({ projectName, results }) => ({
      projeto: projectName,
      nome: `${projectName}, ${[`${file}:${line}:${column}`, ...describes, title].join(' › ')}`,
      rodou: results.some(({ status }) => status !== 'skipped'),
    })),
  ),
  ...suites.flatMap((suite) => testesDe(suite, [...describes, suite.title])),
];

const testesDoRelatorio = ({ suites }: Relatorio) => suites.flatMap((suite) => testesDe(suite));

const [arquivoDaLista, arquivoDosQueRodaram] = process.argv.slice(2);
if (!arquivoDaLista || !arquivoDosQueRodaram) throw new Error('Faltam os dois relatórios.');
const lista = ler(arquivoDaLista);
const esperados = testesDoRelatorio(lista);
const rodaram = testesDoRelatorio(ler(arquivoDosQueRodaram)).filter(({ rodou }) => rodou);

const erros: string[] = [];
console.log('Testes que rodaram em cada projeto, somadas as partes:');
for (const { name } of lista.config.projects) {
  const doProjeto = ({ projeto }: Teste) => projeto === name;
  const total = esperados.filter(doProjeto).length;
  console.log(`  ${name}: ${rodaram.filter(doProjeto).length} de ${total}`);
  if (total === 0) erros.push(`${name} não tem nenhum teste`);
}

const faltam = new Set(esperados.map(({ nome }) => nome));
for (const { nome } of rodaram)
  if (!faltam.delete(nome)) erros.push(`fora da lista ou repetido: ${nome}`);
for (const nome of faltam) erros.push(`não rodou: ${nome}`);

for (const erro of erros) console.error(`Falhou: ${erro}.`);
process.exitCode = erros.length === 0 ? 0 : 1;
