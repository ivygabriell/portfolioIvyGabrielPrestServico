// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { Ia } from './Ia';

it('R-03: em português, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<Ia textos={pt} />)).toEqual(['IA na sua operação']);
});

it('R-03: em inglês, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<Ia textos={en} />)).toEqual(['AI in your operation']);
});
