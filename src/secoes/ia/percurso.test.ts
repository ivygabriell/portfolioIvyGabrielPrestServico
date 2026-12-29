// O caminho do bot até o encaixe (R-20), só com as contas.
import { expect, it } from 'vitest';
import { DURACAO, noPercurso, type Lugar } from './percurso';

const LUGARES: [Lugar, Lugar, Lugar, Lugar] = [
  { x: -150, y: -280 },
  { x: 0, y: -280 },
  { x: 150, y: -280 },
  { x: 0, y: 0 },
];
const em = (ms: number) => noPercurso(ms, LUGARES, 200);

it('R-20: o bot cai do alto sobre o primeiro bloco', () => {
  expect(em(0)).toEqual({ x: -150, y: -480, parada: 0, noAr: true });
  expect(em(250).y).toBe(-430);
  expect(em(500)).toEqual({ x: -150, y: -280, parada: 0, noAr: false });
});

it('R-20: ele espia em cada um dos três blocos de cima', () => {
  expect(em(1199)).toEqual({ x: -150, y: -280, parada: 0, noAr: false });
  expect(em(1800)).toEqual({ x: 0, y: -280, parada: 1, noAr: false });
  expect(em(2700)).toEqual({ x: 150, y: -280, parada: 2, noAr: false });
});

it('R-20: entre dois blocos, ele salta por cima', () => {
  expect(em(1460)).toEqual({ x: -75, y: -326, parada: 1, noAr: true });
});

it('R-20: no fim, ele sobe e cai no lugar vago', () => {
  expect(em(3235).y).toBeLessThan(-280);
  expect(em(DURACAO)).toEqual({ x: 0, y: 0, parada: 3, noAr: false });
});

it('R-20: um quadro atrasado não o tira do lugar vago', () => {
  expect(em(DURACAO + 5000)).toEqual({ x: 0, y: 0, parada: 3, noAr: false });
});
