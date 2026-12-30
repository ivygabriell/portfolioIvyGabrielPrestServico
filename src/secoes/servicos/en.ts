import type { Forma } from '../../textos/tipos';
import type { servicos as pt } from './pt';

export const servicos: Forma<typeof pt> = {
  apoio: 'Which of these do you hear at your company?',
  itens: [
    {
      frase: '“The same copy and paste every day.”',
      servico: 'Process automation',
      resumo: 'One step triggers the next, and nobody repeats the task.',
    },
    {
      frase: '“Customers wait hours for an answer.”',
      servico: 'Automated service on WhatsApp',
      resumo: 'Answers the usual questions and calls your team when needed.',
    },
    {
      frase: '“Everyone has their own spreadsheet.”',
      servico: 'Custom web system',
      resumo: "Your company's information in one place.",
    },
    {
      frase: '“No one knows how much we sold today.”',
      servico: 'Dashboard',
      resumo: "Your company's numbers on one screen.",
    },
    {
      frase: '“We type the same thing in two places.”',
      servico: 'System integration',
      resumo: 'What goes into one system shows up in the other.',
    },
    {
      frase: "“Customers can't find us.”",
      servico: 'Landing page or company website',
      resumo: 'Shows what you sell and receives inquiries.',
    },
    {
      frase: '“My customers live on their phones.”',
      servico: 'Mobile app',
      resumo: 'I put your company there, with an app of your own.',
    },
    {
      frase: '“I have a product idea.”',
      servico: 'First version of your product (SaaS)',
      resumo: 'Your idea live, with the essentials for your first customers to use.',
    },
    {
      frase: '“When something breaks, no one answers.”',
      servico: 'Monthly maintenance and support',
      resumo: 'I look after the system every month, and you know who to call.',
    },
    {
      frase: '“I started a system and it stopped halfway.”',
      servico: 'Project continuation',
      resumo: "I understand what exists, help define what's missing and take it to delivery.",
    },
    {
      frase: '“The system works, but it could be much better.”',
      servico: 'Improving your current system',
      resumo:
        'I organize the code and improve the screens, speed and features of what you already use, without starting over.',
    },
  ],
  // O botão da cena da automação. Só o leitor de tela o lê.
  pausar: 'Pause the flows',
  marca: 'Sample scenes',
};
