// Confere que as partes dos testes de tela, somadas, rodaram cada teste da lista uma vez.
// O merge-reports não acusa uma parte que falta, e o relator só vê uma parte por vez.
// Uso: node tests/metas/soma-das-partes.ts <lista.json> <rodaram.json>, os dois do relator json.
// https://playwright.dev/docs/test-sharding
import { readFileSync } from 'node:fs';

type Suite = {
  specs?: {
    id: string;
    title: string;
    tests: { projectName: string; results: { status: string }[] }[];
  }[];
  suites?: Suite[];
};
type Relatorio = { config: { projects: { name: string }[] }; suites: Suite[] };
type Teste = { projeto: string; chave: string; nome: string; rodou: boolean };

const ler = (arquivo: string): Relatorio => JSON.parse(readFileSync(arquivo, 'utf8'));

const testesDe = ({ specs = [], suites = [] }: Suite): Teste[] => [
  ...specs.flatMap(({ id, title, tests }) =>
    tests.map(({ projectName, results }) => ({
      projeto: projectName,
      chave: `${projectName} ${id}`,
      nome: `${projectName}, ${title}`,
      rodou: results.some(({ status }) => status !== 'skipped'),
    })),
  ),
  ...suites.flatMap(testesDe),
];

const [arquivoDaLista, arquivoDosQueRodaram] = process.argv.slice(2);
if (!arquivoDaLista || !arquivoDosQueRodaram) throw new Error('Faltam os dois relatórios.');
const lista = ler(arquivoDaLista);
const esperados = lista.suites.flatMap(testesDe);
const rodaram = ler(arquivoDosQueRodaram)
  .suites.flatMap(testesDe)
  .filter(({ rodou }) => rodou);

const erros: string[] = [];
console.log('Testes que rodaram em cada projeto, somadas as partes:');
for (const { name } of lista.config.projects) {
  const doProjeto = ({ projeto }: Teste) => projeto === name;
  const total = esperados.filter(doProjeto).length;
  console.log(`  ${name}: ${rodaram.filter(doProjeto).length} de ${total}`);
  if (total === 0) erros.push(`${name} não tem nenhum teste`);
}

const faltam = new Map(esperados.map(({ chave, nome }) => [chave, nome]));
for (const { chave, nome } of rodaram)
  if (!faltam.delete(chave)) erros.push(`fora da lista ou repetido: ${nome}`);
for (const nome of faltam.values()) erros.push(`não rodou: ${nome}`);

for (const erro of erros) console.error(`Falhou: ${erro}.`);
process.exitCode = erros.length === 0 ? 0 : 1;
