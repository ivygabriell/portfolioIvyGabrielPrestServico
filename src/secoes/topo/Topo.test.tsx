// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { Topo } from './Topo';

it('R-03: em português, a seção mostra o título, o apoio e a linha do botão aprovados', () => {
  expect(cabecaDe(<Topo textos={pt} />)).toEqual([
    'Construo o aplicativo da sua empresa.',
    'Para a equipe ou os clientes usarem no celular.',
    'Uma conversa de 30 minutos pelo WhatsApp.',
  ]);
});

it('R-03: em inglês, a seção mostra o título, o apoio e a linha do botão aprovados', () => {
  expect(cabecaDe(<Topo textos={en} />)).toEqual([
    'I build the app your company needs.',
    'For your team or your customers to use on their phones.',
    'A 30-minute conversation on WhatsApp.',
  ]);
});
