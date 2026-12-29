// O tema em uso (R-18). As cores e a escolha pelo aparelho estão no src/estilos/tokens.css. Aqui fica
// só a troca pelo botão: um atributo no <html>, que vale até a página fechar. Nada é guardado.

/** O sinal, na janela, de que o botão trocou o tema. O aparelho não o manda. */
export const TROCA_DE_TEMA = 'troca-de-tema';
/** O tempo e a curva com que a cor nova se espalha, no protótipo. */
const ESPALHAR = { duration: 560, easing: 'cubic-bezier(0.6, 0, 0.15, 1)' };

const aparelhoNoEscuro = () => matchMedia('(prefers-color-scheme: dark)');

export function temaEscuro(): boolean {
  const { tema } = document.documentElement.dataset;
  return tema === undefined ? aparelhoNoEscuro().matches : tema === 'escuro';
}

/** Chama o avisar a cada mudança, da pessoa ou do aparelho, e devolve como parar. */
export function acompanharTema(avisar: () => void): () => void {
  const aparelho = aparelhoNoEscuro();
  aparelho.addEventListener('change', avisar);
  addEventListener(TROCA_DE_TEMA, avisar);
  return () => {
    aparelho.removeEventListener('change', avisar);
    removeEventListener(TROCA_DE_TEMA, avisar);
  };
}

function trocar() {
  const raiz = document.documentElement;
  raiz.dataset.tema = temaEscuro() ? 'claro' : 'escuro';
  // A barra do navegador segue o aparelho até aqui; agora, segue a escolha.
  const papel = getComputedStyle(raiz).getPropertyValue('--papel');
  for (const barra of document.querySelectorAll('meta[name="theme-color"]'))
    barra.setAttribute('content', papel);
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
