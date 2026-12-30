// O movimento que não é da primeira tela (R-21) vem num arquivo só, fora do JavaScript da abertura. O
// contrato está no LEIA.md, e o porquê, em processo/decisoes/004-movimento-depois-da-abertura.md.
type Movimentos = typeof import('../secoes/movimentos');

const INTERACOES = ['scroll', 'pointermove', 'pointerdown', 'keydown'];

/** Espera a pessoa fazer alguma coisa. Quem volta ao meio da página já fez. */
function primeiraInteracao(): Promise<void> {
  if (scrollY > 0) return Promise.resolve();
  return new Promise((pronto) => {
    const fim = new AbortController();
    const chegar = () => {
      fim.abort();
      pronto();
    };
    for (const nome of INTERACOES)
      addEventListener(nome, chegar, { signal: fim.signal, passive: true });
  });
}

/** Quando o arquivo chegou, no relógio da página: a pessoa podia estar no meio de uma rolagem. */
export let chegouEm = -Infinity;

let chegada: Promise<Movimentos | undefined> | undefined;

/**
 * Pede o arquivo na primeira interação, uma vez só para a página toda. Se ele não chega, não devolve
 * nada, e a página segue inteira e parada: o movimento é só um extra.
 */
export const pedirMovimento = () =>
  (chegada ??= primeiraInteracao()
    .then(() => import('../secoes/movimentos'))
    .then((movimentos) => {
      chegouEm = performance.now();
      return movimentos;
    })
    .catch(() => undefined));

/**
 * Liga o movimento de uma parte da página quando o arquivo chega. Chame num efeito ou num ref; a
 * volta desliga, também antes de ele chegar.
 */
export function quandoChegar(ligar: (movimentos: Movimentos) => (() => void) | void): () => void {
  let saiu = false;
  let desligar: (() => void) | void;
  void pedirMovimento().then((movimentos) => {
    if (movimentos && !saiu) desligar = ligar(movimentos);
  });
  return () => {
    saiu = true;
    desligar?.();
  };
}

/** O que pode ir direto num ref: recebe o elemento, liga e devolve o desligar. */
type MovimentoDeRef = (elemento: HTMLElement | null) => () => void;
type NomeDeRef = {
  [Nome in keyof Movimentos]: Movimentos[Nome] extends MovimentoDeRef ? Nome : never;
}[keyof Movimentos];

/** Um ref que liga quando o arquivo chega. Crie fora do componente: `const ligar = refQueChega('trazerPlaca')`. */
export const refQueChega =
  (nome: NomeDeRef): MovimentoDeRef =>
  (elemento) =>
    quandoChegar((movimentos) => movimentos[nome](elemento));
