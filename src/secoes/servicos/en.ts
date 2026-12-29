import type { Forma } from '../../textos/tipos';
import type { servicos as pt } from './pt';

export const servicos: Forma<typeof pt> = {
  apoio: 'Which of these do you hear at your company?',
  itens: [
    {
      frase: '“The team writes it down on paper.”',
      resumo: 'An app to record things on the spot, by phone.',
      exemplos: ['Schedule', 'Visits', 'Orders'],
    },
    {
      frase: '“Everyone has their own spreadsheet.”',
      resumo: "A system with your company's information in one place.",
      exemplos: ['Orders', 'Customers', 'Stock'],
    },
    {
      frase: "“Customers can't find us.”",
      resumo: 'A website that shows what you sell and receives inquiries.',
      exemplos: ['Company page', 'Catalog', 'Contact'],
    },
    {
      frase: '“The same copy and paste every day.”',
      resumo: 'Automation that passes information along, with no retyping.',
      exemplos: ['Notices', 'Records', 'Reports'],
    },
    {
      frase: '“No one can find the document.”',
      resumo: "An AI that answers from your company's documents.",
      exemplos: ['Contracts', 'Manuals', 'Proposals'],
    },
  ],
  marca: 'Sample scenes',
  cenas: {
    aplicativo: ['Visit', 'Delivery', 'Pickup'],
    sistema: ['sales-2', 'sales-final', 'sales'],
    site: ['your company', 'Products, address and contact'],
    automacao: ['Sale', 'Stock', 'Customer notice', 'Order 101'],
    ia: 'Expires on the 12th.',
  },
};
