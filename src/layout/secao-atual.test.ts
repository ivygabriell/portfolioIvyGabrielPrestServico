// A seção que o link de idioma leva (R-03). Cada título diz a que distância está do topo da tela.
import { expect, it } from 'vitest';
import { secaoAtual } from './secao-atual';

const ALTURA = 600;
const titulos = (topo: number, servicos: number, duvidas: number) => [
  { id: '', y: topo },
  { id: 'servicos', y: servicos },
  { id: 'duvidas', y: duvidas },
];

it('R-03: leva a seção que tem o título na metade de cima da tela', () => {
  expect(secaoAtual(titulos(-900, 56, 500), '', ALTURA)).toBe('servicos');
});

it('R-03: com o próximo título ainda embaixo, leva a seção que está sendo lida', () => {
  expect(secaoAtual(titulos(-1500, -400, 500), '', ALTURA)).toBe('servicos');
});

it('R-03: no fim da página, leva a última seção', () => {
  expect(secaoAtual(titulos(-3000, -2000, -300), '', ALTURA)).toBe('duvidas');
});

it('R-03: no fim da página, vale a escolhida no menu que está na tela', () => {
  expect(secaoAtual(titulos(-200, 20, 400), '#duvidas', ALTURA, true)).toBe('duvidas');
});

it('R-03: antes do fim, a seção lida vence a escolhida, mesmo com as duas na tela', () => {
  expect(secaoAtual(titulos(-400, 56, 479), '#duvidas', ALTURA, false)).toBe('servicos');
});

it('R-03: quem escolheu uma seção e subiu até outra leva a que está na tela', () => {
  expect(secaoAtual(titulos(-300, 56, 900), '#duvidas', ALTURA, false)).toBe('servicos');
});

it('R-03: no fim da página, a escolhida que já passou não conta: leva a que está na tela', () => {
  expect(secaoAtual(titulos(-1500, -900, 56), '#servicos', ALTURA, true)).toBe('duvidas');
});

it('R-03: no topo, leva a seção do endereço', () => {
  expect(secaoAtual(titulos(124, 700, 2000), '#duvidas', ALTURA)).toBe('duvidas');
});

it('R-03: no topo, sem seção no endereço, não leva nenhuma', () => {
  expect(secaoAtual(titulos(124, 700, 2000), '', ALTURA)).toBe('');
});

it('R-03: no topo, #top, #conteudo e um endereço desconhecido não contam', () => {
  const levadas = ['#top', '#conteudo', '#nao-existe', '#'].map((endereco) =>
    secaoAtual(titulos(124, 700, 2000), endereco, ALTURA),
  );
  expect(levadas).toEqual(['', '', '', '']);
});

it('R-03: numa tela tão baixa que nem o primeiro título subiu, não leva nenhuma', () => {
  expect(secaoAtual(titulos(400, 900, 2000), '', ALTURA)).toBe('');
});
