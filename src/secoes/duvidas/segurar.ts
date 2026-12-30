// O que segura a página quando uma pergunta abre (R-12). Fica na abertura, e não com o movimento: serve
// a quem toca antes de ele chegar.

/** Abaixo desta largura, as perguntas ficam em lista, como em duvidas.css. */
export const emLista = () => innerWidth < 900;

/**
 * No celular, a resposta que fecha acima puxaria a pergunta tocada para fora da tela. A página rola
 * junto, antes de cada desenho, só o quanto o bloco mudou de lugar: outra rolagem segue o caminho
 * dela. Quando a pessoa rola, a compensação para, porque ela interromperia o embalo do dedo.
 */
export function segurarNaTela(quadro: HTMLElement) {
  const fim = new AbortController();
  const { signal } = fim;
  const raiz = document.documentElement;
  let presa: { bloco: HTMLElement; lugar: number } | undefined;
  let pedido = 0;
  const soltar = () => {
    cancelAnimationFrame(pedido);
    presa = undefined;
    raiz.style.removeProperty('overflow-anchor');
  };
  for (const nome of ['wheel', 'touchmove', 'keydown'])
    addEventListener(nome, soltar, { signal, passive: true });
  signal.addEventListener('abort', soltar);

  function acompanhar() {
    if (!presa) return;
    const top = presa.bloco.offsetTop - presa.lugar;
    presa.lugar += top;
    if (top !== 0) scrollBy({ top, behavior: 'instant' });
  }
  const tamanhos = new ResizeObserver(acompanhar);
  quadro.querySelectorAll('.duvida').forEach((bloco) => tamanhos.observe(bloco));

  const respostas = [...quadro.querySelectorAll('.duvida-resposta')];
  // Vai até as respostas pararem, e não por um tempo fixo: num aparelho lento, a abertura começa tarde.
  function esperarAbertura() {
    if (respostas.some((resposta) => resposta.getAnimations().length > 0)) {
      pedido = requestAnimationFrame(esperarAbertura);
      return;
    }
    // O último passo ainda não foi desenhado, e o observador só avisaria depois.
    acompanhar();
    soltar();
  }

  return {
    /** Chame no toque, antes de a tela mudar, com o bloco tocado. */
    segurar(bloco: HTMLElement) {
      soltar();
      if (!emLista()) return;
      presa = { bloco, lugar: bloco.offsetTop };
      // Alguns navegadores já compensam sozinhos, às vezes por outro bloco: os dois somariam.
      raiz.style.setProperty('overflow-anchor', 'none');
      // No primeiro quadro, a tela já mudou, e a abertura começa.
      pedido = requestAnimationFrame(esperarAbertura);
    },
    desligar() {
      fim.abort();
      tamanhos.disconnect();
    },
  };
}
