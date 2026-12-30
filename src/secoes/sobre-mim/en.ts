import type { Forma } from '../../textos/tipos';
import type { quem as pt } from './pt';

export const quem: Forma<typeof pt> = {
  rotulo: 'About me',
  titulo: 'I take care of your project, from start to finish.',
  legenda: 'Ivy Gabriel · Software Engineer',
  etapas: [
    { nome: 'I talk', texto: 'I understand the problem before I propose anything.' },
    { nome: 'I design', texto: 'The screen starts from the way your team works.' },
    { nome: 'I build', texto: 'I follow quality standards, the way your company needs.' },
    {
      nome: 'I deliver',
      texto: 'The person who started the project is the one who hands it to you.',
    },
  ],
  faixa: 'What you can expect from me',
  promessas: [
    'Your voice is the one that counts',
    "I'm transparent at every step",
    'We agree on everything before we start',
    'I send updates every week',
  ],
  foto: 'Photo of Ivy Gabriel',
};
