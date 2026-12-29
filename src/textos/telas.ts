// O que está escrito dentro das telas de exemplo, na ordem de processo/textos.md. Só o build lê
// este arquivo: o texto sai no HTML e não vai para o JavaScript (src/aparelhos/LEIA.md).
import type { Forma } from './tipos';

const pt = {
  ia: {
    titulo: 'Assistente',
    apoio: 'Lê pedidos, estoque e agenda',
    novaPergunta: 'Nova pergunta',
    pergunta: 'O que eu preciso comprar esta semana?',
    resposta: 'Três itens acabam até sexta.',
    madeira: 'Madeira de pinho',
    naQuinta: 'Acaba na quinta',
    verniz: 'Verniz fosco',
    naSexta: 'Acaba na sexta',
    puxadores: 'Puxadores',
    comprar: 'Comprar',
    montar: 'Montar o pedido',
    dados: 'Ver os dados usados',
  },
  atendimento: {
    empresa: 'Sua empresa',
    situacao: 'responde na hora',
    pergunta: 'Oi! Vocês abrem hoje?',
    resposta: 'Oi! Abrimos, até as 18h. Quer deixar um horário marcado?',
    horario: 'Hoje, 15:30, com o Rui',
    marcado: 'Horário marcado',
    mensagem: 'Mensagem',
    dia: 'Hoje',
    primeiraHora: '14:00',
    horaEscolhida: '15:30',
    ultimaHora: '17:00',
    mapa: 'Ver no mapa',
    remarcar: 'Remarcar',
    aviso: 'Prontinho. Aviso você uma hora antes.',
    obrigada: 'Perfeito, obrigada!',
  },
} as const;

export type TextosDasTelas = Forma<typeof pt>;

const en: TextosDasTelas = {
  ia: {
    titulo: 'Assistant',
    apoio: 'Reads orders, stock and calendar',
    novaPergunta: 'New question',
    pergunta: 'What do I need to buy this week?',
    resposta: 'Three items run out by Friday.',
    madeira: 'Pine wood',
    naQuinta: 'Runs out on Thursday',
    verniz: 'Matte varnish',
    naSexta: 'Runs out on Friday',
    puxadores: 'Handles',
    comprar: 'Buy',
    montar: 'Build the order',
    dados: 'See the data used',
  },
  atendimento: {
    empresa: 'Your company',
    situacao: 'replies right away',
    pergunta: 'Hi! Are you open today?',
    resposta: 'Hi! Yes, until 6 pm. Would you like to book a time?',
    horario: 'Today, 3:30 pm, with Rui',
    marcado: 'Booked',
    mensagem: 'Message',
    dia: 'Today',
    primeiraHora: '2:00',
    horaEscolhida: '3:30',
    ultimaHora: '5:00',
    mapa: 'See on map',
    remarcar: 'Reschedule',
    aviso: 'All set. I’ll remind you an hour before.',
    obrigada: 'Perfect, thank you!',
  },
};

export const TEXTOS_DAS_TELAS = { 'pt-BR': pt, en };
