/** Quanto tempo a rolagem fica parada antes de a cena começar com só um pedaço à vista. */
const PARADA = 1000;

/** Chama quando a rolagem para com um pedaço da parte na tela. A volta desliga. */
export function quandoParar(parte: Element, comecar: () => void): () => void {
  const fim = new AbortController();
  const { signal } = fim;
  let naTela = false;
  let espera: ReturnType<typeof setTimeout> | undefined;
  const contar = () => {
    clearTimeout(espera);
    // No Firefox e no WebKit, um aviso do observador ainda pode chegar depois do disconnect.
    if (signal.aborted) return;
    if (naTela && !document.hidden) espera = setTimeout(comecar, PARADA);
  };
  const observador = new IntersectionObserver((entradas) => {
    naTela = entradas.at(-1)?.isIntersecting ?? naTela;
    contar();
  });
  observador.observe(parte);
  addEventListener('scroll', contar, { signal, passive: true });
  document.addEventListener('visibilitychange', contar, { signal });
  return () => {
    fim.abort();
    observador.disconnect();
    clearTimeout(espera);
  };
}
