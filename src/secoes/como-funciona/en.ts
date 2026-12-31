import type { Forma } from '../../textos/tipos';
import type { como as pt } from './pt';

export const como: Forma<typeof pt> = {
  etapas: [
    { nome: 'Talk', texto: 'I learn how you operate and point out improvements.' },
    {
      nome: 'Proposal',
      texto: 'I put together a solution for your case, with scope, timeline and a fixed price.',
    },
    { nome: 'Build', texto: 'You see the progress and give your opinion.' },
    { nome: 'Delivery', texto: 'I deploy it, train your team and hand over the code.' },
  ],
  pronto: {
    pergunta: 'Already have something finished or half done?',
    resposta: 'I start by looking at what can be reused. I can help you improve or finish it.',
  },
};
