import { topo } from '../secoes/topo/en';
import { servicos } from '../secoes/servicos/en';
import { ia } from '../secoes/ia/en';
import { como } from '../secoes/como-funciona/en';
import { medida } from '../secoes/sob-medida/en';
import { trabalhos } from '../secoes/trabalhos/en';
import { quem } from '../secoes/sobre-mim/en';
import { duvidas } from '../secoes/duvidas/en';
import { orcamento } from '../secoes/chamada-final/en';
import type { Textos } from './tipos';

export const en: Textos = {
  lang: 'en',
  titulo: 'Ivy Gabriel · AI, automation, systems and websites for companies',
  descricao:
    'I’m a Software Engineer. I build AI, automation, systems and websites for your company. Start with a 30-minute conversation on WhatsApp.',
  pular: 'Skip to content',
  botaoDoMenu: 'Menu',
  secoes: {
    servicos: 'Services',
    ia: 'AI',
    como: 'How it works',
    medida: 'Custom built',
    trabalhos: 'Work',
    quem: 'About me',
    duvidas: 'Questions',
  },
  comecar: "Let's get started",
  linhaDoTopo: 'A 30-minute conversation on WhatsApp.',
  linhaDaChamada: 'On WhatsApp.',
  mensagem: "Hi, Ivy! I'd like to book a conversation about my company.",
  aviso: 'WhatsApp will open here with the message ready.',
  rodape: { whatsapp: 'WhatsApp', cidade: 'Anápolis, Brazil', direitos: '© 2026 Ivy Gabriel' },
  som: 'Sound',
  temaEscuro: 'Dark theme',
  abertura: 'IVY GABRIEL',
  leitor: {
    logo: 'Ivy Gabriel, home',
    menu: 'Sections',
    logoDoRodape: 'Ivy Gabriel, back to top',
    menuDoRodape: 'Site sections',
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
    titulo: 'Page not found · Ivy Gabriel',
    frase: 'This page doesn’t exist.',
    apoio: 'The address may have changed or contain a typo.',
    botao: 'Back to home',
  },
  outroIdioma: { curto: 'PT', nome: 'Português' },
};
