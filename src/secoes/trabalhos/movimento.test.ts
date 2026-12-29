import { expect, it } from 'vitest';
import { digitado, noArco } from './movimento';

const DE = { x: 100, y: 46 };
const ATE = { x: 300, y: 46 };

it('R-21: o pulo começa numa aba e termina na outra', () => {
  expect(noArco(DE, ATE, 0)).toEqual(DE);
  expect(noArco(DE, ATE, 1).x).toBe(300);
  expect(noArco(DE, ATE, 1).y).toBeCloseTo(46);
});

it('R-21: no meio do pulo, o bot está entre as duas abas, 50 px acima', () => {
  expect(noArco(DE, ATE, 0.5)).toEqual({ x: 200, y: -4 });
});

it('R-21: o endereço ganha uma letra a cada 32 ms', () => {
  expect([-5, 0, 31, 32, 100].map((ms) => digitado('Sites', ms))).toEqual(['', '', '', 'S', 'Sit']);
});

it('R-21: digitado inteiro, o endereço não passa do nome', () => {
  expect(digitado('Sites', 5000)).toBe('Sites');
});
