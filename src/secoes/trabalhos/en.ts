import type { Forma } from '../../textos/tipos';
import type { trabalhos as pt } from './pt';

export const trabalhos: Forma<typeof pt> = {
  apoio: "Pick a type and open each project's site.",
  categorias: {
    sistemas: 'Systems',
    aplicativos: 'Apps',
    sites: 'Websites',
    paineis: 'Dashboards',
    atendimento: 'Customer service',
  },
  contagem: { um: '1 project', varios: '{n} projects' },
  selo: 'Demo project',
  grupo: 'Choose the type of work',
  itens: {
    oficina: {
      nome: 'Auto shop system',
      frase: "The cars in the lot, the day's deliveries and the missing parts.",
    },
    sistema: { nome: 'Store orders', frase: 'Every order, from quote to delivery.' },
    integra: {
      nome: 'Sales and finance together',
      frase: 'A sale on the phone shows up in finance right away.',
    },
    app: { nome: 'Team visits', frase: 'Records with photo and signature, on the spot.' },
    rotina: { nome: 'Store opening', frase: "The day's checklist, done on the phone." },
    site: {
      nome: 'Furniture store',
      frase: 'The catalog with prices and a button to talk to the store.',
    },
    pousada: { nome: 'Mountain inn', frase: 'Dates, rooms and contact.' },
    cafe: { nome: 'Coffee shop', frase: 'The menu and the order on one page.' },
    painel: {
      nome: "This week's sales",
      frase: 'How much was sold, on which day and through which channel.',
    },
    producao: {
      nome: "Today's production",
      frase: 'What came out and how far it is from the target.',
    },
    atendimento: {
      nome: 'Booked appointment',
      frase: "Customers ask, pick a time and that's it.",
    },
    pizza: { nome: 'Pizza order', frase: 'The order taken and confirmed in the chat.' },
  },
};
