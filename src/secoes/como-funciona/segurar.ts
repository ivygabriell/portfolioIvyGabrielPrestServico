// O que segura a página em "Como funciona" antes de o movimento ligar (R-15). Fica na abertura: o
// arquivo do movimento pode não chegar.
import { estaDentro, voltarAoComeco } from './pagina';

/**
 * Leva ao começo da seção quem estava dentro dela e a perdeu ao girar o celular: deitado, a altura que
 * o CSS reserva some. Depois que o movimento decide, quem cuida disso é o rolar.ts. A volta desliga.
 */
export function segurarAoGirar(secao: Element) {
  const fim = new AbortController();
  const { signal } = fim;
  let dentro = estaDentro(secao);
  addEventListener('scroll', () => (dentro = estaDentro(secao)), { signal, passive: true });
  addEventListener(
    'resize',
    () => {
      if (secao.hasAttribute('data-decidida')) return;
      if (dentro && !estaDentro(secao)) voltarAoComeco(secao);
    },
    { signal },
  );
  return () => fim.abort();
}
