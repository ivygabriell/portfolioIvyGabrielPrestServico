/** O clique do toque só vem um pouco depois de o dedo sair. */
const DEPOIS_DE_SOLTAR = 100;

interface Aperto {
  apertar: () => void;
  soltar: () => void;
  /** Quanto esperar, em ms: arrastar um link ou abrir o menu dele engole o aviso de que a pessoa soltou. */
  prazo: number;
}

/**
 * Avisa quando a pessoa aperta algo no alvo e quando solta. O que se move para nesse tempo: senão, o
 * link ou o botão sairia de baixo do ponteiro, e o clique se perderia. A volta desliga.
 */
export function acompanharAperto(
  alvo: HTMLElement,
  { apertar, soltar, prazo }: Aperto,
): () => void {
  const fim = new AbortController();
  const { signal } = fim;
  let espera: ReturnType<typeof setTimeout> | undefined;
  const soltarEm = (ms: number) => {
    clearTimeout(espera);
    espera = setTimeout(soltar, ms);
  };
  const aoApertar = ({ button }: PointerEvent) => {
    if (button !== 0) return;
    apertar();
    soltarEm(prazo);
  };
  const aoSoltar = () => soltarEm(DEPOIS_DE_SOLTAR);
  alvo.addEventListener('pointerdown', aoApertar, { signal });
  addEventListener('pointerup', aoSoltar, { signal });
  addEventListener('pointercancel', aoSoltar, { signal });
  return () => {
    fim.abort();
    clearTimeout(espera);
  };
}
