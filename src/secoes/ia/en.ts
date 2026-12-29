import type { Forma } from '../../textos/tipos';
import type { ia as pt } from './pt';

export const ia: Forma<typeof pt> = {
  rotulo: 'AI in your operation',
  titulo: "Your company can use AI. I'll help you find out how.",
  blocos: [
    'Orders',
    'Customers',
    'Calendar',
    'Stock',
    'Sales',
    'Messages',
    'Finance',
    'Deliveries',
  ],
  texto:
    "Many companies still don't know how to make the most of AI. I look at your operation and show you where it makes sense.",
};
