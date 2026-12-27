/** O que se move numa cena: um bot, ou o movimento próprio de uma seção. */
export interface Parte {
  /** Lê a tela e faz as contas. Parando, só termina o que começou, e diz se ainda falta. */
  avancar(dt: number, agora: number, parando: boolean): boolean;
  /** Escreve na tela, depois de todas as partes lerem: assim o navegador faz a conta uma vez só. */
  pintar(): void;
  /** Vai direto para o fim: olhos abertos, no chão. De repente, também volta a olhar para a frente. */
  repousar(deRepente: boolean): void;
}

const SEM_INTERACAO = 5000;
const INTERACOES = ['pointermove', 'pointerdown', 'scroll', 'keydown'];

/**
 * O laço de uma cena. Ele só pede quadros com a cena na tela, a aba à vista e o movimento
 * permitido, e para 5 s depois da última interação. Quem chama aborta o sinal, que solta os
 * ouvintes, e desliga. O rodar põe o laço para andar e diz se conseguiu; o acordar, se não
 * conseguiu, manda as partes para o fim.
 */
export function criarLaco(cena: Element, partes: Parte[], signal: AbortSignal) {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
  // Sem valor até o observador responder pela primeira vez.
  let naTela: boolean | undefined;
  let pedido = 0;
  let anterior = 0;
  let ultimaInteracao = performance.now();

  const pode = () => naTela === true && !document.hidden && !reduzido.matches && !signal.aborted;

  function quadro(agora: number) {
    // O primeiro quadro pode ter a hora de antes do pedido, e a aba lenta, um salto grande.
    const dt = Math.min(0.033, Math.max(0, (agora - anterior) / 1000));
    anterior = agora;
    const parando = agora - ultimaInteracao >= SEM_INTERACAO;
    const falta = partes.map((parte) => parte.avancar(dt, agora, parando)).some(Boolean);
    partes.forEach((parte) => parte.pintar());
    // Uma parte pode ter desligado o laço no meio do quadro.
    if (!pode()) parar();
    else if (parando && !falta) parar(false);
    else pedido = requestAnimationFrame(quadro);
  }

  function rodar() {
    if (!pode()) return false;
    if (pedido === 0) {
      anterior = performance.now();
      pedido = requestAnimationFrame(quadro);
    }
    return true;
  }

  function parar(deRepente = true) {
    cancelAnimationFrame(pedido);
    pedido = 0;
    partes.forEach((parte) => parte.repousar(deRepente));
  }

  const conferir = () => {
    if (!rodar() && naTela !== undefined) parar();
  };
  const interagir = () => {
    ultimaInteracao = performance.now();
    rodar();
  };

  const anotar = (entradas: IntersectionObserverEntry[]) => {
    naTela = entradas.at(-1)?.isIntersecting ?? naTela;
    conferir();
  };
  const observador = new IntersectionObserver(anotar);
  observador.observe(cena);
  for (const nome of INTERACOES) addEventListener(nome, interagir, { signal, passive: true });
  document.addEventListener('visibilitychange', conferir, { signal });
  reduzido.addEventListener('change', conferir, { signal });

  return {
    rodar,
    /** O observador da seção pode avisar antes do nosso: vale o que o navegador já mediu. */
    acordar: () => anotar(observador.takeRecords()),
    desligar() {
      observador.disconnect();
      parar();
    },
  };
}
