// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { SobMedida } from './SobMedida';

it('R-03: em português, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<SobMedida textos={pt} />)).toEqual(['Sob medida']);
});

it('R-03: em inglês, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<SobMedida textos={en} />)).toEqual(['Custom built']);
});
