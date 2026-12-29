import type { Forma } from '../../textos/tipos';
import type { topo as pt } from './pt';

export const topo: Forma<typeof pt> = {
  frase: ['I build', 'the app', 'your company needs.'],
  palavras: ['the app', 'the system', 'the website', 'the automation', 'the AI'],
  nomes: ['App', 'System', 'Website', 'Automation', 'AI'],
  usos: [
    'For your team or your customers to use on their phones.',
    'To bring orders, records and processes together.',
    'To present your company and receive inquiries.',
    'So repetitive work runs on its own.',
    "To find answers in your company's documents.",
  ],
  marca: 'Sample screens',
  telas: {
    aplicativo: ['Today', 'Visit', 'Delivery', 'Meeting', 'Schedule'],
    sistema: ['Orders', 'Order 101', 'Approved', 'In review'],
    site: ['your company', 'Your company online.', 'Get in touch'],
    automacao: ['Order comes in', 'Stock is checked', 'Customer is told'],
    ia: [
      'Which contracts expire this month?',
      'Two. The first expires on the 12th.',
      'contracts.pdf',
    ],
  },
  foto: 'Foto de Ivy Gabriel de perfil',
};
