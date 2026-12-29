import type { Forma } from '../../textos/tipos';
import type { medida as pt } from './pt';

export const medida: Forma<typeof pt> = {
  razoes: [
    {
      nome: 'Follows your process',
      texto: "Your company doesn't change how it works to fit the tool.",
    },
    { nome: 'Only what you use', texto: 'No spare screens, no features nobody opens.' },
    {
      nome: 'In your own words',
      texto: "The steps, the rules and the terms are your company's.",
    },
  ],
  ressalva: 'If your process is a common one, an off-the-shelf tool may be enough.',
  chave: { pronta: 'Off the shelf', sobMedida: 'Custom built', leitor: 'Show custom built' },
  titulos: { pronta: 'Tool', sobMedida: 'Your auto shop' },
  ficam: [
    { pronta: 'Accounts', sobMedida: 'Cars in the lot' },
    { pronta: 'Events', sobMedida: "Today's deliveries" },
    { pronta: 'Items', sobMedida: 'Missing parts' },
    { pronta: 'Leads', sobMedida: 'Customers' },
  ],
  saem: [
    'Funnel',
    'Lists',
    'Goals',
    'Tickets',
    'Coupons',
    'Wiki',
    'Fleet',
    'Time clock',
    'Kanban',
    'Forums',
    'Chat',
    'Queues',
    'Forms',
    'Plans',
  ],
  marca: "Example: an auto shop's screen",
};
