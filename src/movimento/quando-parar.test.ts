// @vitest-environment jsdom
// Quando uma cena, como a de IA e a de Serviços, começa com só um pedaço à vista (R-20, R-08, R-21). O jsdom não tem o observador.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { quandoParar } from './quando-parar';

let avisar: (isIntersecting: boolean) => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(aoMudar: (entradas: { isIntersecting: boolean }[]) => void) {
        avisar = (isIntersecting) => aoMudar([{ isIntersecting }]);
      }
      observe() {}
      // O aviso que já estava a caminho: o Firefox e o WebKit o entregam mesmo assim.
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('R-20: com um pedaço à vista, a cena começa 1 segundo depois de a rolagem parar', () => {
  const comecar = vi.fn();
  const desligar = quandoParar(document.body, comecar);
  avisar(true);
  vi.advanceTimersByTime(900);
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(999);
  expect(comecar).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(comecar).toHaveBeenCalledTimes(1);
  desligar();
});

it('R-20: um aviso que chega depois de desligar não começa a cena', () => {
  const comecar = vi.fn();
  quandoParar(document.body, comecar)();
  avisar(true);
  vi.advanceTimersByTime(1500);
  expect(comecar).not.toHaveBeenCalled();
});
