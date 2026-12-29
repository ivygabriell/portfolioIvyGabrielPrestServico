import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  titulo: 'Abrir a loja',
  data: 'Segunda, 12 de janeiro',
  andamento: '5 de 7',
  luzes: 'Ligar as luzes',
  luzesFeito: '7:42, Júlia',
  caixa: 'Conferir o caixa',
  caixaFeito: '7:45, R$ 200,00',
  vitrine: 'Repor a vitrine',
  vitrineFeito: '7:51, com foto',
  pedidos: 'Ver os pedidos da noite',
  pedidosFeito: '7:53, 4 pedidos',
  plantas: 'Regar as plantas',
  entrada: 'Limpar a entrada',
  entradaDica: 'Tire uma foto no fim',
  porta: 'Abrir a porta',
  portaHora: 'Às 8:00',
  foto: 'Tirar foto',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    titulo: 'Open the store',
    data: 'Monday, January 12',
    andamento: '5 of 7',
    luzes: 'Turn on the lights',
    luzesFeito: '7:42, Júlia',
    caixa: 'Check the register',
    caixaFeito: '7:45, R$ 200.00',
    vitrine: 'Restock the display',
    vitrineFeito: '7:51, with photo',
    pedidos: 'See overnight orders',
    pedidosFeito: '7:53, 4 orders',
    plantas: 'Water the plants',
    entrada: 'Clean the entrance',
    entradaDica: 'Take a photo when done',
    porta: 'Open the door',
    portaHora: 'At 8:00',
    foto: 'Take photo',
  },
};
