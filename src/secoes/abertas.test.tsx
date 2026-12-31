// @vitest-environment jsdom
// Quais itens ficam abertos (R-08, R-12): na lista, cada um por si; no computador, um por vez.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAbertas } from './abertas';

let tela: EventTarget & { matches: boolean };
let raiz: Root;

function Lista() {
  const { jaTocou, umPorVez, estaAberta, tocar } = useAbertas();
  return (
    <p data-ja-tocou={jaTocou} data-um-por-vez={umPorVez}>
      {[0, 1, 2].map((i) => (
        <button key={i} onClick={() => tocar(i)}>
          {estaAberta(i) ? 'aberto ' : 'fechado '}
        </button>
      ))}
    </p>
  );
}
const naTela = () => document.body.textContent.trim();
const tocar = (i: number) => act(async () => document.querySelectorAll('button')[i]?.click());
/** A tela passa a ter outra largura, como a do tablet que gira. */
const mudarLargura = (estreita: boolean) =>
  act(async () => {
    tela.matches = estreita;
    tela.dispatchEvent(new Event('change'));
  });

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  tela = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', () => tela);
  document.body.innerHTML = '';
  raiz = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => raiz.render(<Lista />));
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.unstubAllGlobals();
});

it('R-08, R-12: na lista, abrir um item não fecha os outros', async () => {
  await tocar(2);
  expect(naTela()).toBe('aberto fechado aberto');
});

it('R-08, R-12: na lista, tocar no aberto o fecha, também o último', async () => {
  await tocar(0);
  expect(naTela()).toBe('fechado fechado fechado');
});

it('R-08, R-12: na lista, o item fechado abre de novo', async () => {
  await tocar(0);
  await tocar(0);
  expect(naTela()).toBe('aberto fechado fechado');
});

it('R-08, R-12: no computador, abrir um item fecha o anterior', async () => {
  await mudarLargura(false);
  await tocar(2);
  expect(naTela()).toBe('fechado fechado aberto');
});

it('R-08, R-12: no computador, o aberto não fecha', async () => {
  await mudarLargura(false);
  await tocar(0);
  expect(naTela()).toBe('aberto fechado fechado');
  // Nem conta como um toque: o bot e o texto não se movem de novo.
  expect(document.querySelector('p')?.dataset.jaTocou).toBe('false');
});

it('R-08, R-12: quando a tela alarga com vários abertos, fica só o último tocado', async () => {
  await tocar(2);
  await tocar(1);
  await mudarLargura(false);
  expect(naTela()).toBe('fechado aberto fechado');
});

it('R-08, R-12: quando a tela alarga e volta sem ninguém tocar, só o último tocado continua aberto', async () => {
  await tocar(2);
  await tocar(1);
  await mudarLargura(false);
  await mudarLargura(true);
  expect(naTela()).toBe('fechado aberto fechado');
});

it('R-08, R-12: quando a tela alarga com todos fechados, o último tocado abre', async () => {
  await tocar(0);
  await mudarLargura(false);
  expect(naTela()).toBe('aberto fechado fechado');
});

it('R-14: no HTML pronto, o primeiro está aberto, e nenhum avisa que não fecha', () => {
  document.body.innerHTML = renderToString(<Lista />);
  expect(naTela()).toBe('aberto fechado fechado');
  expect(document.querySelector('p')?.dataset.umPorVez).toBe('false');
});
