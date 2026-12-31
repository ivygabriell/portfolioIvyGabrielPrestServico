// @vitest-environment jsdom
// Serviços antes de o arquivo do movimento chegar, ou se ele não chega nunca (R-08, R-14). Aqui
// ninguém interage, e ele não é pedido. Num arquivo à parte: a chegada vale para a página toda.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { interagir } from '../../movimento/interagir';
import { pt } from '../../textos/pt';
import { Servicos } from './Servicos';

let raiz: Root;
const animar = vi.fn(() => ({ finished: Promise.resolve(), cancel() {} }) as unknown as Animation);
beforeEach(async () => {
  animar.mockClear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // Um computador, com movimento.
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  Element.prototype.animate = animar;
  Element.prototype.getAnimations = () => [];
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<Servicos textos={pt} />));
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const aberta = () => document.querySelector('[aria-expanded="true"]')?.textContent;
const abrirUltima = () =>
  act(async () => [...document.querySelectorAll<HTMLElement>('h3 button')].at(-1)?.click());
const pausa = () => document.querySelector<HTMLElement>('.servicos-pausa');

it('R-08: a frase abre na hora, parada, e volta para a tela se sairia por cima', async () => {
  const rolar = vi.fn();
  vi.stubGlobal('scrollBy', rolar);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, -300, 100, 40),
  );
  await abrirUltima();
  expect(aberta()).toBe('“O sistema funciona, mas podia ser bem melhor.”');
  expect(rolar.mock.calls).toEqual([[{ top: -370, behavior: 'instant' }]]);
  expect(animar).not.toHaveBeenCalled();
});

// O último: daqui em diante, o arquivo está na página.
it('R-21: quando o arquivo chega, a frase já aberta não repete a troca, e a pausa aparece', async () => {
  await abrirUltima();
  expect(pausa()?.dataset.liga).toBeUndefined();
  await act(interagir);
  expect(pausa()?.dataset.liga).toBe('');
  expect(aberta()).toBe('“O sistema funciona, mas podia ser bem melhor.”');
  expect(animar).not.toHaveBeenCalled();
  expect(
    document.querySelector<HTMLElement>('.servicos-lista > .bot')?.style.getPropertyValue('--y'),
  ).toBe('');
});
