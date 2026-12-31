// @vitest-environment jsdom
// A seção como ela sai no HTML do build (R-03, R-09, R-14). Na tela, tests/tela/como-funciona.spec.ts.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import type { Textos } from '../../textos/tipos';
import { ComoFunciona } from './ComoFunciona';

// No jsdom, SSR é falso, e a Ilha esperaria para sempre.
vi.stubEnv('SSR', true);

const abrir = (textos: Textos) => {
  document.body.innerHTML = renderToStaticMarkup(<ComoFunciona textos={textos} />);
  return document.body;
};
const textosDe = (seletor: string) =>
  [...document.querySelectorAll(seletor)].map((parte) => parte.textContent);
const atributos = (seletor: string, nome: string) =>
  [...document.querySelectorAll(seletor)].map((parte) => parte.getAttribute(nome));

it('R-03: em português, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<ComoFunciona textos={pt} />)).toEqual(['Como funciona']);
});

it('R-03: em inglês, a seção mostra o título aprovado', () => {
  expect(cabecaDe(<ComoFunciona textos={en} />)).toEqual(['How it works']);
});

it('R-09: cada etapa é um item de uma lista só, na ordem', () => {
  abrir(pt);
  expect(document.querySelectorAll('ol')).toHaveLength(1);
  expect(textosDe('ol > li > h3')).toEqual(['Conversa', 'Proposta', 'Construção', 'Entrega']);
});

it('R-09: embaixo das etapas, a linha de quem já tem algo pronto', () => {
  abrir(pt);
  expect(textosDe('ol ~ p, div:has(> ol) ~ p')).toEqual([
    'Já tem algo pronto ou pela metade? Começo analisando o que dá para aproveitar. Posso te ajudar a melhorar ou finalizar isso.',
  ]);
});

it('R-03: em inglês, a linha de quem já tem algo pronto traz a mesma oferta', () => {
  abrir(en);
  expect(textosDe('ol ~ p, div:has(> ol) ~ p')).toEqual([
    'Already have something finished or half done? I start by looking at what can be reused. I can help you improve or finish it.',
  ]);
});

it('R-05: a seção tem o seu "Vamos começar"', () => {
  abrir(pt);
  expect(textosDe('.botao')).toEqual(['Vamos começar']);
});

it('R-09: cada desenho mostra a sua etapa, com a figura e a linha na mesma janela', () => {
  abrir(pt);
  const janelas = [160, 1160, 2160, 3160].map((x) => `${x} 40 680 580`);
  expect(atributos('.aparelho > svg', 'viewBox')).toEqual(janelas);
  expect(atributos('svg:has(> .como-linha)', 'viewBox')).toEqual(janelas);
});

it('R-09: a linha vai de uma borda à outra de cada desenho, pelo chão', () => {
  abrir(pt);
  expect(atributos('.como-linha', 'd')).toEqual([
    expect.stringMatching(/^M160 600L300 600L300 480L.*L400 480L300 600L840 600$/),
    'M1160 600L1250 600L1250 60L1640 60L1750 170L1750 600L1840 600',
    expect.stringMatching(/^M2160 600L2180 600L2180 170L.*L2820 600L2840 600$/),
    expect.stringMatching(/^M3160 600L3500 600L.*L3240 340L.*L3500 80L.*L3760 340L.*L3840 600$/),
  ]);
});

it('R-09: a figura da Conversa traz o recado de quem procura', () => {
  abrir(pt);
  expect(textosDe('li:first-child text')).toEqual([
    'M',
    'Marina',
    'agora',
    'A equipe anota',
    'tudo no papel.',
  ]);
});

it('R-03: as figuras acompanham a língua', () => {
  abrir(en);
  expect(textosDe('li:last-child text')).toEqual(['Live', 'Team trained', 'Code delivered']);
});

it('R-14: os desenhos não são anunciados, e nada fica em linha', () => {
  abrir(pt);
  const anunciados = [...document.querySelectorAll('svg')].filter(
    (desenho) => !desenho.closest('[aria-hidden="true"]'),
  );
  expect(anunciados).toEqual([]);
  expect(document.querySelectorAll('[style]')).toHaveLength(0);
});

it('R-06: parada, a seção não tem bot', () => {
  expect(abrir(pt).querySelector('.bot')).toBeNull();
});
