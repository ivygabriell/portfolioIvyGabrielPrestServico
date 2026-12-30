// @vitest-environment jsdom
// Quem segura a pessoa em "Como funciona" antes de o movimento ligar (R-14, R-15).
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { segurarAntesDeLigar } from './segurar';

let caixa: DOMRect;
let secao: HTMLElement;
let permitido: EventTarget;
let soltar: () => void;
const rolarPor = vi.fn();

beforeEach(() => {
  document.body.innerHTML = '<section></section>';
  secao = document.querySelector('section')!;
  secao.getBoundingClientRect = () => caixa;
  permitido = new EventTarget();
  vi.stubGlobal('matchMedia', () => permitido);
  vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('scrollBy', rolarPor);
  // O CSS reserva a altura com uma grade.
  secao.style.display = 'grid';
  caixa = new DOMRect(0, 500, 360, 3800);
  soltar = segurarAntesDeLigar(secao);
});
afterEach(() => {
  soltar();
  rolarPor.mockReset();
  vi.unstubAllGlobals();
});

/** A pessoa rola até a seção ficar aqui. */
function rolar(topo: number) {
  caixa = new DOMRect(0, topo, 360, caixa.height);
  dispatchEvent(new Event('scroll'));
}
/** A altura reservada some, e o topo fica onde estava. */
function encolher() {
  secao.style.display = 'block';
  caixa = new DOMRect(0, caixa.top, 780, 900);
}
const AVISOS = {
  'a janela': () => dispatchEvent(new Event('resize')),
  'o movimento reduzido': () => permitido.dispatchEvent(new Event('change')),
  // No Chromium, a rolagem que o navegador corrige avisa antes dos outros.
  'a rolagem': () => dispatchEvent(new Event('scroll')),
};

it.each(Object.entries(AVISOS))(
  'R-14, R-15: perder a seção leva ao começo dela, seja qual for o aviso: %s',
  (_, avisar) => {
    rolar(-3000);
    encolher();
    avisar();
    expect(rolarPor).toHaveBeenCalledExactlyOnceWith({ top: -3000, behavior: 'instant' });
  },
);

it.each([
  ['que continua na seção', -300],
  ['que já passou da seção', -3700],
  ['que ainda não chegou à seção', 200],
])('R-15: a altura que some não mexe com a pessoa %s', (_, topo) => {
  rolar(topo);
  encolher();
  dispatchEvent(new Event('resize'));
  expect(rolarPor).not.toHaveBeenCalled();
});

it('R-15: a barra do navegador que some não puxa quem está saindo da seção', () => {
  // O pé da seção está no meio da tela, e a tela cresce: a altura reservada continua lá.
  rolar(-3390);
  vi.stubGlobal('innerHeight', 880);
  dispatchEvent(new Event('resize'));
  expect(rolarPor).not.toHaveBeenCalled();
});

it('R-15: sem altura reservada, quem cuida da página é o movimento', () => {
  secao.style.display = 'block';
  rolar(-3000);
  encolher();
  dispatchEvent(new Event('resize'));
  expect(rolarPor).not.toHaveBeenCalled();
});

it('R-15: desligado, não mexe mais na página', () => {
  rolar(-3000);
  soltar();
  encolher();
  dispatchEvent(new Event('resize'));
  expect(rolarPor).not.toHaveBeenCalled();
});
