import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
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
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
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
