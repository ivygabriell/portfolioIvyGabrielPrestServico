import { expect, it } from 'vitest';
import { acusar } from './contraste-das-telas';

const LISTA = { 'site: b "Pousada"': 2.2 };
const texto = { nome: 'site: b "Pousada"', minimo: 3 };

it('R-14: um texto abaixo do mínimo fora da lista é acusado, com o nome e o contraste', () => {
  expect(acusar({ nome: 'nova: b "Olá"', minimo: 4.5, contraste: 3.7 }, LISTA)).toEqual([
    'color-contrast: nova: b "Olá" tem 3.70:1, e o mínimo é 4.5:1',
  ]);
});

it('R-14: um texto da lista com o contraste de hoje não é acusado', () => {
  expect(acusar({ ...texto, contraste: 2.15 }, LISTA)).toEqual([]);
});

it('R-14: um texto da lista que piora é acusado', () => {
  expect(acusar({ ...texto, contraste: 2 }, LISTA)).toEqual([
    'color-contrast: site: b "Pousada" tem 2.00:1, e o mínimo é 3:1',
  ]);
});

it('R-14: um texto no mínimo exato não é acusado, dentro ou fora da lista', () => {
  expect(acusar({ ...texto, contraste: 3 }, LISTA)).toEqual([]);
  expect(acusar({ ...texto, contraste: 3 }, {})).toEqual([]);
});

it('R-14: um texto que não deu para medir é acusado', () => {
  expect(acusar({ ...texto, contraste: undefined }, LISTA)).toEqual([
    'color-contrast: site: b "Pousada" não tem nenhum ponto à vista',
  ]);
});
