import { expect, test } from 'vitest';
import { TELAS } from '../../../src/aparelhos/telas';
import { GRUPOS_DE_TELAS, emGrupos } from './grupos';

test('toda tela da lista está num grupo, e só num', () => {
  expect(GRUPOS_DE_TELAS.flat()).toEqual(Object.keys(TELAS));
});

test('a tela que passa do tamanho abre um grupo novo', () => {
  expect(emGrupos(['a', 'b', 'c', 'd', 'e'], 2)).toEqual([['a', 'b'], ['c', 'd'], ['e']]);
});
