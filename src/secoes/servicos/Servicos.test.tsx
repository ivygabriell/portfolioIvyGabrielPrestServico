// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { Servicos } from './Servicos';

it('R-03: em português, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Servicos textos={pt} />)).toEqual([
    'Serviços',
    'Qual destas frases se ouve na sua empresa?',
  ]);
});

it('R-03: em inglês, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Servicos textos={en} />)).toEqual([
    'Services',
    'Which of these do you hear at your company?',
  ]);
});
