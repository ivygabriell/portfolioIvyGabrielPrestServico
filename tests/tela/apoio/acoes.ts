// Onde está cada "Vamos começar", e o "WhatsApp" do rodapé, no lugar de um total fixo: cada seção nova
// põe o seu, e dois PRs que mudam o mesmo total para o mesmo valor entram sem conflito e errados.
import { pt } from '../../../src/textos/pt';

/**
 * O lugar de cada ação: menu, cabecalho, rodape ou o nome da seção. Roda também dentro da página, e
 * por isso não usa nada de fora dela. Em Serviços, cada frase tem a sua, e o lugar diz qual.
 */
export function lugaresDe(acoes: Element[]): string[] {
  return acoes.map((acao) => {
    if (acao.closest('header')) return acao.closest('nav') ? 'menu' : 'cabecalho';
    if (acao.closest('footer')) return 'rodape';
    const secao = acao.closest('main > section');
    const nome = secao?.id || secao?.className || 'fora das seções';
    const frase = nome === 'servicos' ? acao.closest('li') : null;
    return frase
      ? `servicos, frase ${[...(frase.parentElement?.children ?? [])].indexOf(frase) + 1}`
      : nome;
  });
}

const SECOES = ['topo', ...Object.keys(pt.secoes), 'orcamento'];

/**
 * O que está errado nos lugares achados. Cada obrigatório aparece, nenhum se repete, e o que passa
 * deles só pode ser uma seção. Quem cobra o botão de uma seção nova é o teste dela.
 */
export function errosDosLugares(lugares: string[], obrigatorios: string[]): string[] {
  const aceitos = [...obrigatorios, ...SECOES];
  const secaoDe = (lugar: string) => lugar.replace(/, frase \d+$/, '');
  return [
    ...obrigatorios.filter((lugar) => !lugares.includes(lugar)).map((lugar) => `falta: ${lugar}`),
    ...lugares
      .filter((lugar, i) => lugares.indexOf(lugar) !== i)
      .map((lugar) => `repetido: ${lugar}`),
    ...lugares
      .filter((lugar) => !aceitos.includes(secaoDe(lugar)))
      .map((lugar) => `a mais: ${lugar}`),
  ];
}
