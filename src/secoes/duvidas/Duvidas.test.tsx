// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { Duvidas } from './Duvidas';

it('R-03: em português, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Duvidas textos={pt} />)).toEqual([
    'Dúvidas',
    'O que se pergunta antes de contratar.',
  ]);
});

it('R-03: em inglês, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Duvidas textos={en} />)).toEqual([
    'Questions',
    'What people ask before hiring.',
  ]);
});
