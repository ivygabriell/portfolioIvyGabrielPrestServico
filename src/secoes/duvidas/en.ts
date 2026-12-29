import type { Forma } from '../../textos/tipos';
import type { duvidas as pt } from './pt';

export const duvidas: Forma<typeof pt> = {
  apoio: 'What people ask before hiring.',
  itens: [
    {
      pergunta: 'How much does it cost?',
      resposta: 'The price is adapted to your operation. You get a fixed price before we start.',
    },
    {
      pergunta: 'Will I have any monthly cost?',
      resposta: 'It depends on the type of project, but everything is mapped out before we start.',
    },
    {
      pergunta: 'How long does it take?',
      resposta: 'I put the timeline in the proposal. Small projects usually take 1 to 3 weeks.',
    },
    {
      pergunta: 'Do I need to understand technology?',
      resposta: 'No. You explain how you work and I take care of the rest.',
    },
    {
      pergunta: 'Can I ask for changes?',
      resposta: 'Yes. We agree on the changes before we start.',
    },
    {
      pergunta: 'What happens after delivery?',
      resposta: 'I make corrections for 15 days and offer support plans.',
    },
    {
      pergunta: 'Who owns the code?',
      resposta: 'You do, after the final payment.',
    },
    {
      pergunta: 'What if an off-the-shelf tool solves it?',
      resposta: 'I’ll tell you in our conversation, before you spend anything.',
    },
    {
      pergunta: 'Do you continue a project someone else started?',
      resposta:
        'Yes. First I look at the project and how it was built. Then I tell you what can be reused, what has to change and how much it costs.',
    },
    {
      pergunta: 'Do I have to rebuild everything?',
      resposta:
        'Not always. If it can be reused, I reuse it. If rebuilding is better, I explain why before you decide.',
    },
  ],
};
