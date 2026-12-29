import type { Forma } from '../../textos/tipos';
import type { quem as pt } from './pt';

export const quem: Forma<typeof pt> = {
  apoio: 'One person, from start to finish.',
  passos: [
    { nome: 'Talks', texto: 'You speak directly with me from the first contact on.' },
    { nome: 'Designs', texto: 'The screen starts from the way your team works.' },
    { nome: 'Builds', texto: 'You follow the project as it takes shape.' },
    {
      nome: 'Delivers',
      texto: 'The person who started the project is the one who hands it to you.',
    },
  ],
  foto: 'Photo of Ivy Gabriel',
};
