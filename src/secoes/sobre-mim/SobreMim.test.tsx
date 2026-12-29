// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { SobreMim } from './SobreMim';

it('R-03: em português, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<SobreMim textos={pt} />)).toEqual([
    'Sobre mim',
    'Uma pessoa só, do começo ao fim.',
  ]);
});

it('R-03: em inglês, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<SobreMim textos={en} />)).toEqual([
    'About me',
    'One person, from start to finish.',
  ]);
});
