// @vitest-environment jsdom
// Quando o que se move para e volta a andar num aperto (R-14). O uso nos blocos está em entrada.test.ts, e
// na placa, em src/secoes/chamada-final/placa.test.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { acompanharAperto } from './aperto';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('R-14: o movimento só segue 100 ms depois de a pessoa soltar, porque o clique do toque ainda vem', () => {
  const soltar = vi.fn();
  const desligar = acompanharAperto(document.body, { apertar: () => {}, soltar, prazo: 600 });
  document.body.dispatchEvent(new MouseEvent('pointerdown'));
  window.dispatchEvent(new Event('pointerup'));
  vi.advanceTimersByTime(99);
  expect(soltar).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(soltar).toHaveBeenCalledTimes(1);
  desligar();
});

it('R-14: quem solta e aperta de novo logo depois continua segurando o movimento', () => {
  const soltar = vi.fn();
  const desligar = acompanharAperto(document.body, { apertar: () => {}, soltar, prazo: 600 });
  document.body.dispatchEvent(new MouseEvent('pointerdown'));
  window.dispatchEvent(new Event('pointerup'));
  vi.advanceTimersByTime(50);
  document.body.dispatchEvent(new MouseEvent('pointerdown'));
  vi.advanceTimersByTime(100);
  expect(soltar).not.toHaveBeenCalled();
  desligar();
});

it('R-14: desligado no meio de um aperto, não avisa mais nada', () => {
  const [apertar, soltar] = [vi.fn(), vi.fn()];
  const desligar = acompanharAperto(document.body, { apertar, soltar, prazo: 600 });
  document.body.dispatchEvent(new MouseEvent('pointerdown'));
  desligar();
  window.dispatchEvent(new Event('pointerup'));
  document.body.dispatchEvent(new MouseEvent('pointerdown'));
  vi.advanceTimersByTime(1000);
  expect(apertar).toHaveBeenCalledTimes(1);
  expect(soltar).not.toHaveBeenCalled();
});
