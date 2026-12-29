// R-01: os dados de exemplo que a pessoa aprovou para as telas, e o que continua recusado perto deles.
// Como nos outros testes daqui, cada dado é montado em tempo de execução.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { acharNoTexto, lerTermos } from '../../scripts/regras-de-dados-privados.mjs';
import { criarRepositorio, EMAIL, type Repositorio } from './repositorio';

const EXEMPLO = ['ivy.techh', 'gmail.com'].join('@');
const PRECO = ['R', ' 890'].join('$');
const TELA = 'src/aparelhos/telas/entrar.textos.ts';
const ARQUIVOS = [TELA, 'processo/textos.md', 'processo/textos-desenho-novo.md'];

const tiposEm = (caminho: string | undefined, texto: string, termos: RegExp[] = []) =>
  acharNoTexto(texto, termos, [], caminho).map(({ tipo }) => tipo);

it.each(ARQUIVOS)('aceita o e-mail de exemplo em %s', (arquivo) => {
  expect(tiposEm(arquivo, `email: '${EXEMPLO}',\n| E-mail · ${EXEMPLO} · Senha |`)).toEqual([]);
});

it.each(ARQUIVOS)('R-01: outro e-mail em %s continua acusado', (arquivo) => {
  expect(tiposEm(arquivo, `'${EXEMPLO}' '${EMAIL}'`)).toEqual(['e-mail']);
});

it.each(ARQUIVOS)('R-01: um preço em %s continua acusado', (arquivo) => {
  expect(tiposEm(arquivo, `'${EXEMPLO}' '${PRECO}'`)).toEqual(['preço']);
});

it.each([
  ['outra tela', 'src/aparelhos/telas/ia.textos.ts'],
  ['um arquivo de mesmo nome em outra pasta', `copia/${TELA}`],
  ['um arquivo com o nome mais longo', `${TELA}.bak`],
  ['um texto sem arquivo', undefined],
])('R-01: o e-mail de exemplo em %s continua acusado', (_, caminho) => {
  expect(tiposEm(caminho, EXEMPLO)).toEqual(['e-mail']);
});

it.each([
  ['uma letra antes', `x${EXEMPLO}`],
  ['uma letra com acento antes', `é${EXEMPLO}`],
  ['um nome antes', `rui.${EXEMPLO}`],
  ['um sinal antes', `:${EXEMPLO}`],
  ['uma letra depois', `${EXEMPLO}x`],
  ['um número depois', `${EXEMPLO}1`],
  ['outro domínio depois', `${EXEMPLO}.br`],
  ['um hífen depois', `${EXEMPLO}-x`],
  ['outra "@" depois', `${EXEMPLO}@x`],
  ['maiúsculas', EXEMPLO.toUpperCase()],
])('R-01: o e-mail de exemplo com %s continua acusado', (_, texto) => {
  expect(tiposEm(TELA, `'${texto}'`)).toEqual(['e-mail']);
});

it.each([
  ['no começo', 'ivy'],
  ['no meio', 'techh'],
])('R-01: um termo da lista privada %s do e-mail de exemplo continua acusado', (_, termo) => {
  expect(tiposEm(TELA, EXEMPLO, lerTermos(termo))).toEqual(['termo da lista privada']);
});

const repositorios: Repositorio[] = [];
function novo() {
  const repo = criarRepositorio();
  repositorios.push(repo);
  return repo;
}
afterAll(() => repositorios.forEach((repo) => repo.apagar()));

let recusado: { codigo: number | null; saida: string };
const commits: Record<string, string> = {};
beforeAll(() => {
  const repo = novo();
  repo.escrever('solto.md', EXEMPLO);
  repo.escrever('apagado.md', EXEMPLO);
  repo.escrever(TELA, `'${EXEMPLO}'\n'${EMAIL}'\n`);
  commits.posto = repo.commit('põe');
  rmSync(join(repo.pasta, 'apagado.md'));
  commits.mensagem = repo.commit(`tira\n\n${EXEMPLO}`);
  recusado = repo.verificar();
}, 60_000);

it.each([
  ['em outro arquivo', () => 'e-mail em solto.md:1\n'],
  ['num arquivo apagado do histórico', () => `e-mail em apagado.md:1 (commit ${commits.posto})`],
  ['na mensagem', () => `e-mail em mensagem do commit:3 (commit ${commits.mensagem})`],
])('R-01: a verificação recusa o e-mail de exemplo %s, sem o repetir', (_, relato) => {
  expect(recusado.codigo).toBe(1);
  expect(recusado.saida).toContain(relato());
  expect(recusado.saida).not.toContain(EXEMPLO);
});

it('R-01: no arquivo da tela, a verificação recusa só a linha do outro e-mail', () => {
  expect(recusado.saida).toContain(`e-mail em ${TELA}:2\n`);
  expect(recusado.saida).not.toContain(`${TELA}:1`);
});

it('a verificação aceita o e-mail de exemplo nos arquivos dele, também no histórico', () => {
  const repo = novo();
  for (const arquivo of ARQUIVOS) repo.escrever(arquivo, `'${EXEMPLO}'\n`);
  repo.commit('põe');
  rmSync(join(repo.pasta, TELA));
  repo.commit('tira');
  const { codigo, saida } = repo.verificar();
  expect(saida).toContain('nada acusado');
  expect(codigo).toBe(0);
});
