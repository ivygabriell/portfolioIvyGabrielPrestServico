// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { Trabalhos } from './Trabalhos';

it('R-03: em português, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<Trabalhos textos={pt} />)).toEqual(['Trabalhos']);
});

it('R-03: em inglês, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<Trabalhos textos={en} />)).toEqual(['Work']);
});
