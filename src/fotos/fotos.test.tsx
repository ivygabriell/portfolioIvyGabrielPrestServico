// @vitest-environment jsdom
// As duas fotos, como saem no HTML do build (R-07, R-11). Na tela, tests/tela/fotos.spec.ts.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { en } from '../textos/en';
import { pt } from '../textos/pt';
import { FotoDeFrente, FotoDoTopo } from './fotos';

const ler = (html: string) => {
  const { body, head } = new DOMParser().parseFromString(html, 'text/html');
  const imagem = (body.querySelector('img') ?? head.querySelector('img')) as HTMLImageElement;
  return { imagem, avisos: [...head.querySelectorAll('link'), ...body.querySelectorAll('link')] };
};
const topo = ler(renderToStaticMarkup(<FotoDoTopo alt={pt.topo.foto} />));
const frente = ler(renderToStaticMarkup(<FotoDeFrente alt={pt.quem.foto} />));

it('R-07: a foto do topo sai em três larguras, e quem escolhe é o navegador', () => {
  expect(topo.imagem.getAttribute('srcset')).toBe(
    '/foto-topo-480.webp 480w, /foto-topo-640.webp 640w, /foto-topo-839.webp 839w',
  );
  expect(topo.imagem.getAttribute('src')).toBe('/foto-topo-839.webp');
  expect(topo.imagem.getAttribute('sizes')).toBe(
    '(max-width: 559px) calc(68vw - 27px), (max-width: 899px) min(71vw, 422px), min(36vw, 538px, calc(96vh - 221px))',
  );
});

it('R-07: a foto do topo é pedida logo, com prioridade', () => {
  expect(topo.imagem.getAttribute('fetchpriority')).toBe('high');
  expect(topo.imagem.hasAttribute('loading')).toBe(false);
  // O React põe o aviso no começo do HTML, com as mesmas larguras: o navegador não baixa duas.
  expect(topo.avisos.map((aviso) => aviso.getAttribute('rel'))).toEqual(['preload']);
  expect(topo.avisos[0]?.getAttribute('imagesrcset')).toBe(topo.imagem.getAttribute('srcset'));
  expect(topo.avisos[0]?.getAttribute('imagesizes')).toBe(topo.imagem.getAttribute('sizes'));
});

it('R-11: a foto de frente só carrega perto da tela', () => {
  expect(frente.imagem.getAttribute('src')).toBe('/foto-756.webp');
  expect(frente.imagem.getAttribute('loading')).toBe('lazy');
  expect(frente.avisos).toEqual([]);
});

it('R-07, R-11: as duas reservam o lugar antes de carregar', () => {
  expect([topo.imagem.width, topo.imagem.height]).toEqual([839, 964]);
  expect([frente.imagem.width, frente.imagem.height]).toEqual([756, 652]);
});

it('R-07: a descrição do topo é a mesma nas duas línguas, e a imagem diz que está em português', () => {
  expect(en.topo.foto).toBe(pt.topo.foto);
  expect(topo.imagem.alt).toBe('Foto de Ivy Gabriel de perfil');
  expect(topo.imagem.lang).toBe('pt-BR');
});

it('R-11: a descrição da foto de frente está na língua da página', () => {
  expect([pt.quem.foto, en.quem.foto]).toEqual(['Foto de Ivy Gabriel', 'Photo of Ivy Gabriel']);
  expect(frente.imagem.alt).toBe(pt.quem.foto);
  expect(frente.imagem.hasAttribute('lang')).toBe(false);
});
