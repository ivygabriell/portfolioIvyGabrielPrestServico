// O que segura a página em "Como funciona" antes de o movimento ligar (R-14, R-15). Fica na abertura: o
// arquivo do movimento pode não chegar.
import { PERMITIDO, estaDentro, voltarAoComeco } from './pagina';

/** Se o CSS está guardando a altura de quando ela rola: só nesse caso a seção é uma grade. */
const temReserva = (secao: Element) => getComputedStyle(secao).display === 'grid';

/**
 * Leva ao começo da seção quem estava dentro dela e a perdeu porque a altura reservada sumiu: o celular
 * girou, ou a pessoa reduziu o movimento. A ordem dos avisos muda com o navegador; por isso todos fazem
 * a mesma conta. A volta desliga.
 */
export function segurarAntesDeLigar(secao: Element) {
  const fim = new AbortController();
  const { signal } = fim;
  let reservada = false;
  let dentro = false;
  function conferir() {
    const agora = temReserva(secao);
    if (reservada && !agora && dentro && !estaDentro(secao)) voltarAoComeco(secao);
    reservada = agora;
    dentro = estaDentro(secao);
  }
  conferir();
  addEventListener('scroll', conferir, { signal, passive: true });
  addEventListener('resize', conferir, { signal });
  matchMedia(PERMITIDO).addEventListener('change', conferir, { signal });
  return () => fim.abort();
}
