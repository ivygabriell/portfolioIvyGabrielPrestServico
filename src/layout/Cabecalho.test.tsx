// @vitest-environment jsdom
// O que o cabeçalho faz ao escolher um link (R-03, R-04). O jsdom não tem popover nem posição na
// tela: tudo fica em 0, como no topo. O navegador de verdade está em tests/tela/.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, it, vi } from 'vitest';
import { pt } from '../textos/pt';
import { Cabecalho } from './Cabecalho';

let fechadas: string[] = [];

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // O jsdom não tem o tema do aparelho.
  vi.stubGlobal('matchMedia', () => new EventTarget());
  fechadas = [];
  HTMLElement.prototype.hidePopover = function () {
    fechadas.push(this.id);
  };
  document.body.innerHTML =
    '<div></div><main><section><h1>Topo</h1></section><section id="duvidas"><h2>Dúvidas</h2></section></main>';
  // O jsdom não navega.
  document.body.addEventListener('click', (evento) => evento.preventDefault());
  const raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<Cabecalho textos={pt} />));
});

const link = (texto: string) => {
  const achado = [...document.querySelectorAll('a')].find((a) => a.textContent === texto);
  if (!achado) throw new Error(`não há o link ${texto}`);
  return achado;
};

it('R-04: escolher uma seção fecha a lista', () => {
  link('Dúvidas').click();
  expect(fechadas).toEqual(['cabecalho-lista']);
});

it('R-03: o link de idioma do menu leva a seção do endereço e fecha a lista', () => {
  location.hash = '#duvidas';
  link('English').click();
  expect(link('English').getAttribute('href')).toMatch(/\/en\/#duvidas$/);
  expect(fechadas).toEqual(['cabecalho-lista']);
});

// O clique direito dispara os dois, e o do meio só o primeiro: cada um tem de bastar.
it.each(['pointerdown', 'contextmenu'])('R-03: o %s já põe a seção no link', (evento) => {
  location.hash = '#duvidas';
  link('EN').dispatchEvent(new MouseEvent(evento, { bubbles: true }));
  expect(link('EN').getAttribute('href')).toMatch(/\/en\/#duvidas$/);
});

it('R-04: num navegador sem popover, escolher uma seção não dá erro', () => {
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
  const erros: string[] = [];
  addEventListener('error', (evento) => {
    evento.preventDefault();
    erros.push(evento.message);
  });
  link('Dúvidas').click();
  expect(erros).toEqual([]);
});

it('R-03: o link de idioma do computador, sem seção no endereço, vai sem #', () => {
  location.hash = '';
  link('EN').click();
  expect(link('EN').getAttribute('href')).toMatch(/\/en\/$/);
});
