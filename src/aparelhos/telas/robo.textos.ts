import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  nome: 'Robô',
  situacao: 'automático',
  escolha: 'Escolha uma opção:',
  vendas: '1 para vendas',
  suporte: '2 para suporte',
  financeiro: '3 para financeiro',
  voltar: '0 para voltar',
  oi: 'Oi?',
  invalida: 'Opção inválida.',
  dia: 'Hoje',
  mensagem: 'Mensagem',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    nome: 'Bot',
    situacao: 'automatic',
    escolha: 'Choose an option:',
    vendas: '1 for sales',
    suporte: '2 for support',
    financeiro: '3 for billing',
    voltar: '0 to go back',
    oi: 'Hello?',
    invalida: 'Invalid option.',
    dia: 'Today',
    mensagem: 'Message',
  },
};
