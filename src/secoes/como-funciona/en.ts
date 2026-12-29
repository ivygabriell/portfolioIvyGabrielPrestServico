import type { Forma } from '../../textos/tipos';
import type { como as pt } from './pt';

export const como: Forma<typeof pt> = [
  { nome: 'Talk', texto: 'You describe the problem in your own words.' },
  { nome: 'Quote', texto: 'You see what will be done and the price before we start.' },
  { nome: 'Build', texto: 'You follow the project as it takes shape.' },
  { nome: 'Delivery', texto: 'You receive the project ready to use.' },
];
