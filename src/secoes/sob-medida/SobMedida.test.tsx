// @vitest-environment jsdom
// O que a seção diz e a ordem em que o leitor de tela lê (R-03, R-10). A cena está em cena.test.ts.
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import type { Textos } from '../../textos/tipos';
import { SobMedida } from './SobMedida';

// Como no build: fora dele, as telas esperariam para sempre.
beforeEach(() => vi.stubEnv('SSR', true));
afterEach(() => vi.unstubAllEnvs());

/** Os títulos, os textos e os botões que o leitor de tela lê, na ordem da página. */
function leitura(textos: Textos) {
  const html = renderToStaticMarkup(<SobMedida textos={textos} />);
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  pagina.querySelectorAll('[aria-hidden="true"]').forEach((desenho) => desenho.remove());
  return [...pagina.querySelectorAll('h2, h3, p, a, button')].map(
    ({ tagName, textContent }) => `${tagName} ${textContent}`,
  );
}

it('R-03: em português, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<SobMedida textos={pt} />)).toEqual([
    'Sob medida',
    'Não começo de um modelo pronto. Começo do contexto da sua empresa.',
  ]);
});

it('R-03: em inglês, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<SobMedida textos={en} />)).toEqual([
    'Custom built',
    "I don't start from a template. I start from your company's context.",
  ]);
});

it('R-10: em português, o leitor de tela lê os cartões, os motivos e as ações, e não os desenhos', () => {
  expect(leitura(pt)).toEqual([
    'H2 Sob medida',
    'P Não começo de um modelo pronto. Começo do contexto da sua empresa.',
    'H3 Pronto',
    'P Igual para todo mundo.',
    'H3 Sob medida',
    'P Construído para uma empresa só.',
    'H3 Sigo o seu processo',
    'P A empresa não muda o jeito de trabalhar para caber na ferramenta.',
    'H3 Faço só o que você usa',
    'P Sem tela sobrando, sem função que ninguém abre.',
    'H3 Com os nomes da casa',
    'P As etapas, as regras e as palavras são as da sua empresa.',
    'BUTTON Vamos começar',
    'BUTTON Ver de novo',
    'P Telas de exemplo',
  ]);
});

it('R-10: em inglês, o leitor de tela lê os cartões, os motivos e as ações, e não os desenhos', () => {
  expect(leitura(en)).toEqual([
    'H2 Custom built',
    "P I don't start from a template. I start from your company's context.",
    'H3 Off the shelf',
    'P The same for everyone.',
    'H3 Custom built',
    'P Built for one company only.',
    'H3 I follow your process',
    "P Your company doesn't change how it works to fit the tool.",
    'H3 I build only what you use',
    'P No spare screens, no features nobody opens.',
    'H3 In your own words',
    "P The steps, the rules and the terms are your company's.",
    "BUTTON Let's get started",
    'BUTTON Play again',
    'P Sample screens',
  ]);
});
