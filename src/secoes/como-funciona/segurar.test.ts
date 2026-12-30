// @vitest-environment jsdom
// Quem segura a pessoa em "Como funciona" antes de o movimento ligar (R-15).
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { segurarAoGirar } from './segurar';

let caixa: DOMRect;
let secao: HTMLElement;
let soltar: () => void;
const rolarPor = vi.fn();

beforeEach(() => {
  document.body.innerHTML = '<section></section>';
  secao = document.querySelector('section')!;
  secao.getBoundingClientRect = () => caixa;
  vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('scrollBy', rolarPor);
  caixa = new DOMRect(0, 500, 360, 3800);
  soltar = segurarAoGirar(secao);
});
afterEach(() => {
  soltar();
  rolarPor.mockReset();
  vi.unstubAllGlobals();
});

/** A pessoa rola até a seção ficar aqui. */
function rolar(topo: number) {
  caixa = new DOMRect(0, topo, 360, 3800);
  dispatchEvent(new Event('scroll'));
}
/** A tela muda, e a seção fica com esta altura. */
function girar(altura: number) {
  caixa = new DOMRect(0, caixa.top, 780, altura);
  dispatchEvent(new Event('resize'));
}

it('R-15: girar o celular e perder a seção leva ao começo dela', () => {
  rolar(-3000);
  girar(900);
  expect(rolarPor).toHaveBeenCalledExactlyOnceWith({ top: -3000, behavior: 'instant' });
});

it.each([
  ['que continua na seção', -300],
  ['que já passou da seção', -3700],
  ['que ainda não chegou à seção', 200],
])('R-15: girar o celular não mexe com a pessoa %s', (_, topo) => {
  rolar(topo);
  girar(900);
  expect(rolarPor).not.toHaveBeenCalled();
});

it('R-15: depois que o movimento decide, quem cuida da página é ele', () => {
  rolar(-3000);
  secao.toggleAttribute('data-decidida', true);
  girar(900);
  expect(rolarPor).not.toHaveBeenCalled();
});

it('R-15: desligado, não mexe mais na página', () => {
  rolar(-3000);
  soltar();
  girar(900);
  expect(rolarPor).not.toHaveBeenCalled();
});
