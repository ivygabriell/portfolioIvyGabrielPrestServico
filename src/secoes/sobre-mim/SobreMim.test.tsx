// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import type { Textos } from '../../textos/tipos';
import { SobreMim } from './SobreMim';

afterEach(() => vi.unstubAllEnvs());

const lerSecao = (textos: Textos) =>
  new DOMParser().parseFromString(renderToStaticMarkup(<SobreMim textos={textos} />), 'text/html');

/** O que a seção diz, na ordem em que se lê. */
const lidos = (textos: Textos) =>
  [...lerSecao(textos).querySelectorAll('h2, h3, p, li > button, li > span')].map(
    (parte) => parte.textContent,
  );

it('R-01, R-11: o texto dentro dos objetos segue a língua da página', () => {
  // O desenho dos objetos só sai no build.
  vi.stubEnv('SSR', true);
  const noRecado = (textos: Textos) =>
    [...lerSecao(textos).querySelectorAll('.sobre-recado text')].map((parte) => parte.textContent);
  expect(noRecado(pt)).toEqual(['Me conta', 'como é hoje?', 'agora']);
  expect(noRecado(en)).toEqual(['How does it', 'work today?', 'now']);
});

it('R-03, R-11: em português, a seção diz os textos aprovados', () => {
  expect(lidos(pt)).toEqual([
    'Sobre mim',
    'Eu cuido do seu projeto, do começo ao fim.',
    'Ivy Gabriel · Engenheiro de Software',
    'Converso',
    'Entendo o problema antes de propor.',
    'Desenho',
    'A tela nasce do jeito como a sua equipe trabalha.',
    'Construo',
    'Sigo padrões de qualidade, do jeito que a sua empresa precisa.',
    'Entrego',
    'Quem começou o projeto é quem entrega na sua mão.',
    'O que você pode esperar de mim',
    'Sua voz é a que manda',
    'Sou transparente em cada etapa',
    'Combino tudo antes de começar',
    'Mando atualizações toda semana',
  ]);
});

it('R-03, R-11: em inglês, a seção diz os textos aprovados', () => {
  expect(lidos(en)).toEqual([
    'About me',
    'I take care of your project, from start to finish.',
    'Ivy Gabriel · Software Engineer',
    'I talk',
    'I understand the problem before I propose anything.',
    'I design',
    'The screen starts from the way your team works.',
    'I build',
    'I follow quality standards, the way your company needs.',
    'I deliver',
    'The person who started the project is the one who hands it to you.',
    'What you can expect from me',
    'Your voice is the one that counts',
    "I'm transparent at every step",
    'We agree on everything before we start',
    'I send updates every week',
  ]);
});
