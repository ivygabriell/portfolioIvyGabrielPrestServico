// R-01: os dados de exemplo que a pessoa aprovou para as telas, e o que continua recusado perto deles.
// Como nos outros testes daqui, cada dado é montado em tempo de execução.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  acharNoTexto,
  EXEMPLOS_ACEITOS,
  lerTermos,
} from '../../scripts/regras-de-dados-privados.mjs';
import { criarRepositorio, EMAIL, type Repositorio } from './repositorio';

const EXEMPLO = ['ivy.techh', 'gmail.com'].join('@');
const emReais = (numero: string) => ['R', ` ${numero}`].join('$');
const PRECO = emReais('999');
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

// Os 23 valores que a pessoa aprovou em 2026-12-29, como cada tela os escreve nas duas línguas.
const VALORES = {
  cafe: ['7', '10', '12'],
  cliente: ['210', '890'],
  integra: [
    ...['180', '2.235', '2,235', '8.940', '8,940', '340,00', '340.00', '615,00', '615.00'],
    ...['920,00', '920.00', '1.280,00', '1,280.00'],
  ],
  painel: ['145', '2.980', '2,980', '12.480', '12,480'],
  pizza: ['58', '58,00', '58.00', '6,00', '6.00', '64,00', '64.00'],
  rotina: ['200,00', '200.00'],
  saas: ['1.862', '1,862'],
  sistema: [
    ...['340,00', '340.00', '615,00', '615.00', '740,00', '740.00', '920,00', '920.00'],
    ...['1.280,00', '1,280.00', '1.960,00', '1,960.00'],
  ],
  site: ['75', '210', '890'],
};
const textosDe = (tela: string) => `src/aparelhos/telas/${tela}.textos.ts`;
const casos = Object.entries(VALORES).flatMap(([tela, valores]) =>
  valores.map((valor) => ({ tela, valor })),
);

it.each(casos)('aceita $valor na tela $tela e nos textos aprovados', ({ tela, valor }) => {
  const preco = emReais(valor);
  expect(tiposEm(textosDe(tela), `preco: '${preco}',`)).toEqual([]);
  expect(tiposEm('processo/textos.md', `| Tela | A · ${preco} · B | C · ${preco} |`)).toEqual([]);
  expect(tiposEm('processo/textos-desenho-novo.md', `| ${preco} |`)).toEqual([]);
});

it.each(casos)('R-01: $valor, da tela $tela, continua acusado fora dela', ({ valor }) => {
  const preco = `'${emReais(valor)}'`;
  expect(tiposEm('src/aparelhos/telas/ia.textos.ts', preco)).toEqual(['preço']);
  expect(tiposEm('src/textos/pt.ts', preco)).toEqual(['preço']);
  expect(tiposEm(undefined, preco)).toEqual(['preço']);
});

it.each(casos)(
  'R-01: $valor, da tela $tela, com mais alguma coisa é acusado',
  ({ tela, valor }) => {
    const preco = emReais(valor);
    const comMais = [
      ...['0', '.000', ',000', ',5', ' 000', ' mil', ' por mês', '/mês', '\n000', '%'],
      // O resto do número colado ao que encerra o texto, também escrito como código.
      ...["'500", '"500', '`500', '·500', ' ·500', '|500', ' |500', '&#39;500', '%27500', '＇500'],
      "'mil",
    ];
    const acusados = comMais.map((resto) => tiposEm(textosDe(tela), `'${preco}${resto}'`));
    expect(acusados).toEqual(comMais.map(() => ['preço']));
  },
);

it('R-01: a lista da trava é só a que a pessoa aprovou, com os arquivos de cada dado', () => {
  const comuns = [
    'processo/textos.md',
    'processo/textos-desenho-novo.md',
    'scripts/regras-de-dados-privados.mjs',
  ];
  expect(EXEMPLOS_ACEITOS).toEqual([
    { tipo: 'e-mail', texto: EXEMPLO, arquivos: [TELA, ...comuns] },
    ...casos.map(({ tela, valor }) => ({
      tipo: 'preço',
      texto: emReais(valor),
      arquivos: [textosDe(tela), ...comuns],
    })),
  ]);
});

it.each([
  ['a mais que o aprovado', 'sistema', '341,00'],
  ['sem os centavos', 'sistema', '340'],
  ['de outra tela', 'painel', '890'],
  ['sem os centavos que a pizza usa', 'pizza', '6'],
  ['que o protótipo tem e nenhuma tela mostra', 'integra', '180,00'],
])('R-01: um valor %s continua acusado', (_, tela, valor) => {
  expect(tiposEm(textosDe(tela), `'${emReais(valor)}'`)).toEqual(['preço']);
});

it('R-01: um valor diferente nos textos aprovados continua acusado', () => {
  expect(tiposEm('processo/textos.md', `| ${emReais('75')} · ${emReais('76')} |`)).toEqual([
    'preço',
  ]);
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
  repo.escrever('valor.md', emReais('75'));
  repo.escrever(textosDe('site'), `'${emReais('75')}'\n'${emReais('76')}'\n`);
  commits.posto = repo.commit('põe');
  rmSync(join(repo.pasta, 'apagado.md'));
  // Entre aspas, como a regra os aceita num arquivo: aqui, só a falta do arquivo os recusa.
  commits.mensagem = repo.commit(`tira\n\n'${EXEMPLO}'\n'${emReais('75')}'`);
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

it.each([
  ['em outro arquivo', () => 'preço em valor.md:1\n'],
  ['na mensagem', () => `preço em mensagem do commit:4 (commit ${commits.mensagem})`],
  ['com outro número, na tela dele', () => `preço em ${textosDe('site')}:2\n`],
])('R-01: a verificação recusa um valor de exemplo %s', (_, relato) => {
  expect(recusado.saida).toContain(relato());
  expect(recusado.saida).not.toContain(`${textosDe('site')}:1`);
});

it('R-01: no arquivo da tela, a verificação recusa só a linha do outro e-mail', () => {
  expect(recusado.saida).toContain(`e-mail em ${TELA}:2\n`);
  expect(recusado.saida).not.toContain(`${TELA}:1`);
});

it('a verificação aceita os dados de exemplo nos arquivos deles, também no histórico', () => {
  const repo = novo();
  for (const arquivo of ARQUIVOS) repo.escrever(arquivo, `'${EXEMPLO}'\n`);
  repo.escrever(textosDe('site'), `'${emReais('75')}'\n`);
  repo.commit('põe');
  rmSync(join(repo.pasta, TELA));
  repo.commit('tira');
  const { codigo, saida } = repo.verificar();
  expect(saida).toContain('nada acusado');
  expect(codigo).toBe(0);
});
