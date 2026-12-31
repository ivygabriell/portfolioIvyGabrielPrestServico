// O que a busca do navegador acha em Serviços e em Dúvidas (R-08, R-12): o texto fechado também, e ele
// abre. Fica na abertura: a pessoa pode buscar antes de o arquivo do movimento chegar.
// https://html.spec.whatwg.org/multipage/interaction.html#ancestor-hidden-until-found-revealing-algorithm
import { flushSync } from 'react-dom';

/**
 * O navegador que abre o que achou e espera o texto fechar antes de o esconder. Nos outros, o texto
 * fechado continua como era: neles, o hidden o tiraria da tela no meio da troca.
 */
const temBusca = () =>
  'onbeforematch' in document && CSS.supports('transition-behavior', 'allow-discrete');

/**
 * O ref do texto que abre e fecha. O React só conhece o hidden de ligar e desligar, e por isso o
 * until-found é posto aqui, só com script: sem ele, ninguém abriria o texto. O estilo da seção diz como
 * ele fica fechado.
 */
export const achavel = (aberto: boolean, abrir: () => void) => (texto: HTMLElement | null) => {
  if (!texto || !temBusca()) return;
  if (aberto) {
    texto.removeAttribute('hidden');
    return;
  }
  texto.setAttribute('hidden', 'until-found');
  // Na hora e sem animar (secao.css): logo depois do aviso, o navegador rola até o texto. Se a altura
  // ainda fosse crescer, ela o levaria para fora da tela.
  const achar = () => {
    const secao = texto.closest('section');
    secao?.toggleAttribute('data-achando', true);
    flushSync(abrir);
    // Lido aqui, o lugar final já vale, e as transições podem voltar.
    texto.getBoundingClientRect();
    secao?.toggleAttribute('data-achando', false);
  };
  texto.addEventListener('beforematch', achar);
  return () => texto.removeEventListener('beforematch', achar);
};
