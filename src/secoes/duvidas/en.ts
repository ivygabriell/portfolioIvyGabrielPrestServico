import type { Forma } from '../../textos/tipos';
import type { duvidas as pt } from './pt';

export const duvidas: Forma<typeof pt> = {
  apoio: 'What people ask before hiring.',
  itens: [
    {
      pergunta: 'How much does it cost?',
      resposta: 'I charge per project. You see the price in the quote, before we start.',
    },
    {
      pergunta: 'How long does it take?',
      resposta: 'It depends on the project. You see the timeline in the quote, before we start.',
    },
    {
      pergunta: 'Do I need to understand technology?',
      resposta:
        'No. You describe the problem in your own words, and I take care of the technical side.',
    },
    {
      pergunta: 'What happens after delivery?',
      resposta: 'Support is available. Its length and scope depend on the contract.',
    },
    {
      pergunta: 'Who owns the code?',
      resposta: "You do. The project's code stays with the client.",
    },
    {
      pergunta: 'What if an off-the-shelf tool solves it?',
      resposta:
        'That can happen. If your process is a common one, an off-the-shelf tool may be enough.',
    },
  ],
};
