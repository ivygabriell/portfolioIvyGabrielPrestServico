// R-03: os textos do site são os aprovados em processo/textos.md, nas duas línguas.
import { readFileSync, rmSync } from 'node:fs';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import type { Textos } from '../../src/textos/tipos';
import { chaveDaSecao, comDesenhos, desenhos } from './das-telas';
import { folhas } from './folhas';
import { copiarProjeto, escrever, rodar } from '../trava/projeto';

// O que só o leitor de tela lê e o idioma da página, que não estão em processo/textos.md.
const SO_NO_SITE = [
  'pt-BR | en',
  'Ivy Gabriel, início | Ivy Gabriel, home',
  'Seções | Sections',
  'Ivy Gabriel, voltar ao início | Ivy Gabriel, back to top',
  'Seções do site | Site sections',
];

/** Uma célula junta vários textos: "**Conversa** · Você conta", "Contas → Clientes". */
const separar = (celula: string) =>
  celula
    .split(/\*\*|·|→|\((?:leitor de tela|screen reader|no celular):|\)/)
    .map((texto) => texto.trim())
    .filter((texto) => texto !== '');

/** Junta cada texto em português com o seu par em inglês. */
function parear(emPortugues: string[], emIngles: string[]): string[] {
  expect(emIngles, `${emPortugues}`).toHaveLength(emPortugues.length);
  return emPortugues.map((texto, i) => `${texto} | ${emIngles[i]}`);
}

// Toda linha com "|" é de tabela: a que não dá nenhum texto foi mal lida.
const aprovados = () =>
  readFileSync('processo/textos.md', 'utf8')
    .split('\n')
    .filter((linha) => linha.includes('|') && !/^\|[-|]+$|\| Inglês \|$/.test(linha))
    .flatMap((linha) => {
      expect(linha).toMatch(/^\|.*[^ |].*\|.*[^ |].*\|$/);
      const [emPortugues = '', emIngles = ''] = linha.split('|').slice(-3, -1);
      return parear(separar(emPortugues), separar(emIngles));
    });

const separados = (textos: unknown) => folhas(textos).flatMap(separar);

/** Os textos do site, com os que não estão em processo/textos.md primeiro. */
const doSite = ({ lang, leitor, ...aprovados }: Textos) =>
  separados([lang, leitor, comDesenhos(aprovados, desenhos(lang))]);

// Na ordem de lá: duas respostas trocadas entre si, nas duas línguas, também são um erro.
it('R-03: o site tem todos os textos aprovados e nenhum outro, cada um com a sua tradução', () => {
  expect(parear(doSite(pt), doSite(en))).toEqual([...SO_NO_SITE, ...aprovados()]);
});

it('R-03: o texto do desenho de uma seção vem logo depois dos textos dela', () => {
  const textos = { topo: 'frase', servicos: 'apoio' };
  const todos = [
    { secao: undefined, textos: 'tela de várias' },
    { secao: 'topo', textos: 'desenho do topo' },
  ];
  expect(folhas(comDesenhos(textos, todos))).toEqual([
    'frase',
    'desenho do topo',
    'apoio',
    'tela de várias',
  ]);
});

it('R-03: o desenho de uma seção que o site ainda não usa também é cobrado', () => {
  const todos = [{ secao: 'nova', textos: 'desenho novo' }];
  expect(folhas(comDesenhos({ topo: 'frase' }, todos))).toEqual(['frase', 'desenho novo']);
});

it('os textos de uma seção com dois nomes exportados falham, e o erro diz quais', () => {
  expect(() => chaveDaSecao('src/secoes/topo/pt.ts', { topo: {}, outro: {} })).toThrow(
    'src/secoes/topo/pt.ts exporta topo, outro',
  );
});

let pasta: string;
beforeEach(() => {
  pasta = copiarProjeto();
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

function tirar(chave: string, arquivo: string) {
  const antes = readFileSync(arquivo, 'utf8');
  const depois = antes.replace(new RegExp(`^ {2}${chave}: .*\\n`, 'm'), '');
  expect(depois).not.toBe(antes);
  escrever(pasta, arquivo, depois);
}

// É a primeira coisa que o npm run build confere.
const conferirTipos = () => rodar(pasta, ['npm', 'run', 'check:tipos']);

it('R-03: um texto que falta em inglês para o build, que diz qual', { timeout: 60_000 }, () => {
  tirar('aviso', 'src/textos/en.ts');
  const { passou, saida } = conferirTipos();
  expect(passou).toBe(false);
  expect(saida).toMatch(/src\/textos\/en\.ts.*'aviso'/);
});

it('R-03: um texto que falta em português para o build, que diz qual', { timeout: 60_000 }, () => {
  tirar('aviso', 'src/textos/pt.ts');
  const { passou, saida } = conferirTipos();
  expect(passou).toBe(false);
  expect(saida).toMatch(/src\/textos\/en\.ts.*'aviso'/);
});

it('R-03: um texto que falta em inglês numa seção para o build', { timeout: 60_000 }, () => {
  tirar('foto', 'src/secoes/sobre-mim/en.ts');
  const { passou, saida } = conferirTipos();
  expect(passou).toBe(false);
  expect(saida).toMatch(/src\/secoes\/sobre-mim\/en\.ts.*'foto'/);
});

it('R-03: um texto que falta em português numa seção para o build', { timeout: 60_000 }, () => {
  tirar('foto', 'src/secoes/sobre-mim/pt.ts');
  const { passou, saida } = conferirTipos();
  expect(passou).toBe(false);
  expect(saida).toMatch(/src\/secoes\/sobre-mim\/en\.ts.*'foto'/);
});
