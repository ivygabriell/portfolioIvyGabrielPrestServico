// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { ComoFunciona } from './ComoFunciona';

it('R-03: em português, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<ComoFunciona textos={pt} />)).toEqual(['Como funciona']);
});

it('R-03: em inglês, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<ComoFunciona textos={en} />)).toEqual(['How it works']);
});
