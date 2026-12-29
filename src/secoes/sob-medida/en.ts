import type { Forma } from '../../textos/tipos';
import type { medida as pt } from './pt';

export const medida: Forma<typeof pt> = {
  apoio: "I don't start from a template. I start from your company's context.",
  pronto: { nome: 'Off the shelf', texto: 'The same for everyone.' },
  sobMedida: { nome: 'Custom built', texto: 'Built for one company only.' },
  motivos: [
    {
      nome: 'I follow your process',
      texto: "Your company doesn't change how it works to fit the tool.",
    },
    { nome: 'I build only what you use', texto: 'No spare screens, no features nobody opens.' },
    {
      nome: 'In your own words',
      texto: "The steps, the rules and the terms are your company's.",
    },
  ],
  repetir: 'Play again',
  marca: 'Sample screens',
};
