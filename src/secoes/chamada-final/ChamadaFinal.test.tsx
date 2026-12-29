// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { ChamadaFinal } from './ChamadaFinal';

it('R-03: em português, a seção mostra o título, o apoio e a linha do botão aprovados', () => {
  expect(cabecaDe(<ChamadaFinal textos={pt} />)).toEqual([
    'Traga o problema.',
    'O primeiro passo é uma conversa.',
    'Pelo WhatsApp.',
  ]);
});

it('R-03: em inglês, a seção mostra o título, o apoio e a linha do botão aprovados', () => {
  expect(cabecaDe(<ChamadaFinal textos={en} />)).toEqual([
    'Bring the problem.',
    'The first step is a conversation.',
    'On WhatsApp.',
  ]);
});
