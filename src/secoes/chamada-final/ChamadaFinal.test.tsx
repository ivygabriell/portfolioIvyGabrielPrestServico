// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { ChamadaFinal } from './ChamadaFinal';

it('R-03: em português, a seção mostra só o título e a frase aprovados', () => {
  expect(cabecaDe(<ChamadaFinal textos={pt} />)).toEqual([
    'Traga o problema.',
    'Você vai ter uma reunião diretamente comigo, onde ofereço uma consultoria gratuita na sua operação.',
  ]);
});

it('R-03: em inglês, a seção mostra só o título e a frase aprovados', () => {
  expect(cabecaDe(<ChamadaFinal textos={en} />)).toEqual([
    'Bring the problem.',
    'You’ll have a meeting directly with me, where I offer a free consultation on your operation.',
  ]);
});

it('R-13: sem script, os cinco bots e a placa com o botão já estão na página', () => {
  const html = renderToStaticMarkup(<ChamadaFinal textos={pt} />);
  const secao = new DOMParser().parseFromString(html, 'text/html').querySelector('#orcamento');
  const cores = [...(secao?.querySelectorAll('.bot') ?? [])].map(({ classList }) => classList[1]);
  expect(cores).toEqual(['bot-cobalto', 'bot-mostarda', 'bot-laranja', 'bot-verde', 'bot-tinta']);
  expect(secao?.querySelector('.placa .botao')?.textContent).toBe('Vamos começar');
  expect(html).not.toContain('data-placa');
});
