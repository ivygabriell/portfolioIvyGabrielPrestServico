import type { Forma } from '../../textos/tipos';
import type { topo as pt } from './pt';

export const topo: Forma<typeof pt> = {
  frase: ['The right technology', 'for your company', 'starts here.'],
  servicos: {
    ia: { palavra: 'The right AI', nome: 'AI' },
    automacao: { palavra: 'The right automation', nome: 'Automation' },
    sistema: { palavra: 'The right system', nome: 'System' },
    atendimento: { palavra: 'The right service', nome: 'Customer service' },
    site: { palavra: 'The right website', nome: 'Website' },
  },
  apoio: 'I build AI, automation, systems and websites around the way your company works.',
  marca: 'Sample screens',
  escolha: 'Choose the service',
  etiqueta: 'Ivy Gabriel · Software Engineer',
  foto: 'Foto de Ivy Gabriel de perfil',
};
