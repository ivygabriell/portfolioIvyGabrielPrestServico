// O que segura a página em Serviços (R-08). Fica na abertura: o serviço de cima, ao fechar, pode levar
// a frase escolhida para fora da tela, também antes de o arquivo do movimento chegar.

/** O espaço que fica acima da frase escolhida, em pixels: cabe o bot. */
const FOLGA = 70;

/** Mantém na tela a frase que acabou de abrir. Chame o segurar depois de a tela mudar. */
export function segurarFrase(lista: HTMLElement) {
  const fim = new AbortController();
  let pedido = 0;

  // Um laço só dele, e só durante a troca: o dos bots chega depois.
  function quadro() {
    const frase = lista.querySelector('.servicos-aberto h3') ?? lista;
    const { top } = frase.getBoundingClientRect();
    if (top < FOLGA) scrollBy({ top: top - FOLGA, behavior: 'instant' });
    // Vai até a lista parar, e não por um tempo fixo: num aparelho lento, a troca começa tarde.
    pedido = lista.getAnimations().length > 0 ? requestAnimationFrame(quadro) : 0;
  }
  const soltar = () => cancelAnimationFrame(pedido);

  // Quem rola ou usa o teclado no meio da troca vai para onde quer. O gesto que abre a frase vem
  // antes do segurar, e a repetição da tecla ainda segurada não conta.
  const agir = (gesto: Event) => {
    if (!(gesto instanceof KeyboardEvent && gesto.repeat)) soltar();
  };
  for (const gesto of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
    addEventListener(gesto, agir, { signal: fim.signal, passive: true });

  return {
    segurar() {
      soltar();
      quadro();
    },
    desligar() {
      soltar();
      fim.abort();
    },
  };
}
