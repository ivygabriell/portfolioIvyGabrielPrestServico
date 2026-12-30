import { topo } from '../secoes/topo/pt';
import { servicos } from '../secoes/servicos/pt';
import { ia } from '../secoes/ia/pt';
import { como } from '../secoes/como-funciona/pt';
import { medida } from '../secoes/sob-medida/pt';
import { trabalhos } from '../secoes/trabalhos/pt';
import { quem } from '../secoes/sobre-mim/pt';
import { duvidas } from '../secoes/duvidas/pt';
import { orcamento } from '../secoes/chamada-final/pt';

// Os textos aprovados em processo/textos.md, na ordem de lá. O tests/textos/ compara os dois.
// Os de cada seção ficam na pasta dela, em src/secoes/; aqui, os que várias partes usam.
// O que só o leitor de tela lê, e não está lá, fica em "leitor".
export const pt = {
  lang: 'pt-BR',
  titulo: 'Ivy Gabriel · IA, automações, sistemas e sites para empresas',
  descricao:
    'Sou Engenheiro de Software. Construo IA, automações, sistemas e sites para a sua empresa. Comece com uma conversa de 30 minutos pelo WhatsApp.',
  pular: 'Ir para o conteúdo',
  botaoDoMenu: 'Menu',
  // As chaves são os id das seções; o nome é também o título de cada uma, menos o da IA.
  secoes: {
    servicos: 'Serviços',
    ia: 'IA',
    como: 'Como funciona',
    medida: 'Sob medida',
    trabalhos: 'Trabalhos',
    quem: 'Sobre mim',
    duvidas: 'Dúvidas',
  },
  comecar: 'Vamos começar',
  linhaDoTopo: 'Uma conversa de 30 minutos pelo WhatsApp.',
  linhaDaChamada: 'Pelo WhatsApp.',
  mensagem: 'Olá, Ivy! Quero marcar uma conversa sobre a minha empresa.',
  aviso: 'Aqui abre o WhatsApp com a mensagem pronta.',
  rodape: { whatsapp: 'WhatsApp', cidade: 'Anápolis - GO', direitos: '© 2026 Ivy Gabriel' },
  // Também só do leitor de tela, mas estão em processo/textos.md.
  som: 'Som',
  temaEscuro: 'Tema escuro',
  abertura: 'IVY GABRIEL',
  leitor: {
    logo: 'Ivy Gabriel, início',
    menu: 'Seções',
    logoDoRodape: 'Ivy Gabriel, voltar ao início',
    menuDoRodape: 'Seções do site',
  },
  topo,
  servicos,
  ia,
  como,
  medida,
  trabalhos,
  quem,
  duvidas,
  orcamento,
  naoEncontrada: {
    titulo: 'Página não encontrada · Ivy Gabriel',
    frase: 'Esta página não existe.',
    apoio: 'O endereço pode ter mudado ou estar com erro.',
    botao: 'Voltar ao início',
  },
  // O link que leva ao outro idioma.
  outroIdioma: { curto: 'EN', nome: 'English' },
} as const;
