// Os trabalhos (R-17), num arquivo só. Para trocar, tirar ou acrescentar um, mexa só na LISTA: a
// janela se ajeita à quantidade. As linhas de processo/textos.md seguem a mesma ordem.
import type { NomeDaTela } from '../../aparelhos/telas';
import type { Idioma } from '../../textos/tipos';
import type { trabalhos } from './pt';

export interface Trabalho {
  /** A tela de exemplo, de src/aparelhos/telas/. */
  tela: NomeDaTela;
  /** Onde mora o site dele. Vazio, a prévia avisa ao clicar e a produção esconde o trabalho. */
  endereco: string;
  textos: Record<Idioma, { nome: string; frase: string }>;
}

export interface Categoria {
  id: keyof typeof trabalhos.categorias;
  cor: 'mostarda' | 'cobalto' | 'laranja' | 'lilas' | 'verde';
  trabalhos: Trabalho[];
}

export const LISTA: Categoria[] = [
  {
    id: 'sistemas',
    cor: 'mostarda',
    trabalhos: [
      {
        tela: 'oficina',
        endereco: '',
        textos: {
          'pt-BR': {
            nome: 'Sistema da oficina',
            frase: 'Os carros no pátio, as entregas do dia e as peças em falta.',
          },
          en: {
            nome: 'Auto shop system',
            frase: "The cars in the lot, the day's deliveries and the missing parts.",
          },
        },
      },
      {
        tela: 'sistema',
        endereco: '',
        textos: {
          'pt-BR': { nome: 'Pedidos da loja', frase: 'Cada pedido, do orçado ao entregue.' },
          en: { nome: 'Store orders', frase: 'Every order, from quote to delivery.' },
        },
      },
      {
        tela: 'integra',
        endereco: '',
        textos: {
          'pt-BR': {
            nome: 'Venda e financeiro juntos',
            frase: 'A venda no celular já aparece no financeiro.',
          },
          en: {
            nome: 'Sales and finance together',
            frase: 'A sale on the phone shows up in finance right away.',
          },
        },
      },
    ],
  },
  {
    id: 'aplicativos',
    cor: 'cobalto',
    trabalhos: [
      {
        tela: 'app',
        endereco: '',
        textos: {
          'pt-BR': {
            nome: 'Visitas da equipe',
            frase: 'O registro com foto e assinatura, na hora.',
          },
          en: { nome: 'Team visits', frase: 'Records with photo and signature, on the spot.' },
        },
      },
      {
        tela: 'rotina',
        endereco: '',
        textos: {
          'pt-BR': { nome: 'Abertura da loja', frase: 'A lista do dia, conferida no celular.' },
          en: { nome: 'Store opening', frase: "The day's checklist, done on the phone." },
        },
      },
    ],
  },
  {
    id: 'sites',
    cor: 'laranja',
    trabalhos: [
      {
        tela: 'site',
        endereco: '',
        textos: {
          'pt-BR': {
            nome: 'Loja de móveis',
            frase: 'O catálogo com preços e um botão para falar com a loja.',
          },
          en: {
            nome: 'Furniture store',
            frase: 'The catalog with prices and a button to talk to the store.',
          },
        },
      },
      {
        tela: 'pousada',
        endereco: '',
        textos: {
          'pt-BR': { nome: 'Pousada na serra', frase: 'As datas, os quartos e o contato.' },
          en: { nome: 'Mountain inn', frase: 'Dates, rooms and contact.' },
        },
      },
      {
        tela: 'cafe',
        endereco: '',
        textos: {
          'pt-BR': { nome: 'Cafeteria', frase: 'O cardápio e o pedido em uma página.' },
          en: { nome: 'Coffee shop', frase: 'The menu and the order on one page.' },
        },
      },
    ],
  },
  {
    id: 'paineis',
    cor: 'lilas',
    trabalhos: [
      {
        tela: 'painel',
        endereco: '',
        textos: {
          'pt-BR': { nome: 'Vendas da semana', frase: 'Quanto vendeu, em que dia e por onde.' },
          en: {
            nome: "This week's sales",
            frase: 'How much was sold, on which day and through which channel.',
          },
        },
      },
      {
        tela: 'producao',
        endereco: '',
        textos: {
          'pt-BR': { nome: 'Produção do dia', frase: 'O que saiu e quanto falta para a meta.' },
          en: {
            nome: "Today's production",
            frase: 'What came out and how far it is from the target.',
          },
        },
      },
    ],
  },
  {
    id: 'atendimento',
    cor: 'verde',
    trabalhos: [
      {
        tela: 'atendimento',
        endereco: '',
        textos: {
          'pt-BR': {
            nome: 'Horário marcado',
            frase: 'O cliente pergunta, escolhe a hora e pronto.',
          },
          en: { nome: 'Booked appointment', frase: "Customers ask, pick a time and that's it." },
        },
      },
      {
        tela: 'pizza',
        endereco: '',
        textos: {
          'pt-BR': {
            nome: 'Pedido da pizzaria',
            frase: 'O pedido anotado e confirmado na conversa.',
          },
          en: { nome: 'Pizza order', frase: 'The order taken and confirmed in the chat.' },
        },
      },
    ],
  },
];

const textosEm = (idioma: Idioma) =>
  LISTA.flatMap(({ trabalhos }) => trabalhos.map(({ textos }) => textos[idioma]));

/** Só para o teste que compara o site com processo/textos.md. */
export const TEXTOS = {
  'pt-BR': /* @__PURE__ */ textosEm('pt-BR'),
  en: /* @__PURE__ */ textosEm('en'),
};
