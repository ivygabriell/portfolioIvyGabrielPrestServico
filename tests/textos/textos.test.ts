// R-03: os textos do site são os aprovados em processo/textos.md, nas duas línguas.
import { readFileSync, rmSync } from 'node:fs';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import type { Textos } from '../../src/textos/tipos';
import { copiarProjeto, escrever, rodar } from '../trava/projeto';

// O que só o leitor de tela lê e o idioma da página, que não estão em processo/textos.md.
const SO_NO_SITE = [
  'pt-BR | en',
  'Ivy Gabriel, início | Ivy Gabriel, home',
  'Seções | Sections',
  'Ivy Gabriel, voltar ao início | Ivy Gabriel, back to top',
  'Seções do site | Site sections',
  'Escolher o serviço | Choose the service',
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

const folhas = (textos: unknown): string[] =>
  typeof textos === 'string' ? separar(textos) : Object.values(textos as object).flatMap(folhas);

/** No site, os textos do topo ficam juntos por serviço; em processo/textos.md, por tipo. */
function topoNaOrdemDeLa({ frase, servicos, marca }: Textos['topo']) {
  const lista = Object.values(servicos);
  const deCada = (tipo: 'palavra' | 'nome' | 'uso' | 'telas') => lista.map((item) => item[tipo]);
  return [frase, deCada('palavra'), deCada('nome'), deCada('uso'), marca, deCada('telas')];
}

/** Os textos do site, com os que não estão em processo/textos.md primeiro. */
const doSite = ({ lang, leitor, ...aprovados }: Textos) =>
  folhas([lang, leitor, { ...aprovados, topo: topoNaOrdemDeLa(aprovados.topo) }]);

// Na ordem de lá: duas respostas trocadas entre si, nas duas línguas, também são um erro.
it('R-03: o site tem todos os textos aprovados e nenhum outro, cada um com a sua tradução', () => {
  expect(parear(doSite(pt), doSite(en))).toEqual([...SO_NO_SITE, ...aprovados()]);
});

// A ordem de lá é montada à mão: um texto novo que ficasse de fora não seria comparado.
it.each([pt, en])('R-03: a comparação não deixa nenhum texto de fora, em $lang', (textos) => {
  expect(doSite(textos).sort()).toEqual(folhas(textos).sort());
});

let pasta: string;
beforeEach(() => {
  pasta = copiarProjeto();
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

function tirarAviso(arquivo: string) {
  const antes = readFileSync(arquivo, 'utf8');
  const depois = antes.replace(/^ {2}aviso: .*\n/m, '');
  expect(depois).not.toBe(antes);
  escrever(pasta, arquivo, depois);
}

// É a primeira coisa que o npm run build confere.
const conferirTipos = () => rodar(pasta, ['npm', 'run', 'check:tipos']);

it('R-03: um texto que falta em inglês para o build, que diz qual', { timeout: 60_000 }, () => {
  tirarAviso('src/textos/en.ts');
  const { passou, saida } = conferirTipos();
  expect(passou).toBe(false);
  expect(saida).toMatch(/src\/textos\/en\.ts.*'aviso'/);
});

it('R-03: um texto que falta em português para o build, que diz qual', { timeout: 60_000 }, () => {
  tirarAviso('src/textos/pt.ts');
  const { passou, saida } = conferirTipos();
  expect(passou).toBe(false);
  expect(saida).toMatch(/src\/textos\/en\.ts.*'aviso'/);
});
