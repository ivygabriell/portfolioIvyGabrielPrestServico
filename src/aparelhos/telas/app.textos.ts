import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  titulo: 'Visitas',
  assinatura: 'Assinatura',
  resumo: 'Hoje, 3 paradas · 18 km',
  padaria: 'Padaria Sol',
  salvas: 'Foto e assinatura salvas',
  mercado: 'Mercado Lima',
  casa: 'Casa Nova',
  endereco: 'Rua das Acácias, 120',
  registrar: 'Registrar visita',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    titulo: 'Visits',
    assinatura: 'Signature',
    resumo: 'Today, 3 stops · 18 km',
    padaria: 'Padaria Sol',
    salvas: 'Photo and signature saved',
    mercado: 'Mercado Lima',
    casa: 'Casa Nova',
    endereco: '120 Acacia Street',
    registrar: 'Record visit',
  },
};
