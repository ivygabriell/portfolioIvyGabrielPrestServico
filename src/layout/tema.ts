// O tema em uso (R-18). A página abre sempre no claro, qualquer que seja o do aparelho. As cores estão no
// src/estilos/tokens.css. Aqui fica só a troca pelo botão: um atributo no <html>, que vale até a página
// fechar. Nada é guardado.

/** O sinal, na janela, de que o botão trocou o tema. */
export const TROCA_DE_TEMA = 'troca-de-tema';
/** O tempo e a curva com que a cor nova se espalha, no protótipo. */
const ESPALHAR = { duration: 560, easing: 'cubic-bezier(0.6, 0, 0.15, 1)' };

export const temaEscuro = (): boolean => document.documentElement.dataset.tema === 'escuro';

/** Chama o avisar a cada troca e devolve como parar. */
export function acompanharTema(avisar: () => void): () => void {
  addEventListener(TROCA_DE_TEMA, avisar);
  return () => removeEventListener(TROCA_DE_TEMA, avisar);
}

function trocar() {
  const raiz = document.documentElement;
  raiz.dataset.tema = temaEscuro() ? 'claro' : 'escuro';
  const papel = getComputedStyle(raiz).getPropertyValue('--papel');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', papel);
  dispatchEvent(new Event(TROCA_DE_TEMA));
}

/** Troca o tema. A cor nova se espalha a partir do botão, se o navegador souber e a pessoa quiser. */
export function trocarTema(botao: Element) {
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (semMovimento || !('startViewTransition' in document)) {
    trocar();
    return;
  }
  const { left, top, width, height } = botao.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  // Até o canto mais longe do botão.
  const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const clipPath = [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`];
  document.startViewTransition(trocar).ready.then(
    () => {
      document.documentElement.animate(
        { clipPath },
        { ...ESPALHAR, pseudoElement: '::view-transition-new(root)' },
      );
    },
    // Outro clique no meio, ou a aba escondida: o tema troca do mesmo jeito, sem o movimento.
    () => {},
  );
}
