// O que se move em Serviços (R-21, R-08): o bot, que pula até a frase aberta, a rolagem, que a mantém
// na tela, e o texto dela, que sobe parte por parte. Os tempos e as distâncias são os do protótipo.
import { animarBots } from '../../movimento/bots';
import { suaviza } from '../../movimento/contas';
import { CHEGAR, ateOFim, semMovimento } from '../../movimento/entrada';

/** A viagem do bot e a abertura no estilo, com uma folga, em milissegundos. */
const VIAGEM = 480;
const TROCA = 560;
/** O espaço que fica acima da frase escolhida, em pixels: cabe o bot. */
const FOLGA = 70;

/**
 * O bot que vai até a frase aberta. O estilo já o põe no lugar dela: o --y é só a distância que
 * falta. Chame o sair antes de trocar a frase, e o chegar depois de a tela mudar.
 */
export function ligarServicos(lista: HTMLElement) {
  let distancia = 0;
  let saida: { y: number; quando: number } | undefined;
  let acompanhando = false;
  const fim = new AbortController();

  const frase = () => lista.querySelector<HTMLElement>('.servicos-aberto h3') ?? lista;
  /** O serviço de cima, ao fechar, pode levar a frase para fora da tela. */
  function acompanhar() {
    if (!acompanhando) return;
    const { top } = frase().getBoundingClientRect();
    if (top < FOLGA) scrollBy({ top: top - FOLGA, behavior: 'instant' });
  }
  function por(y: number) {
    distancia = y;
    lista.querySelector<HTMLElement>('.bot')?.style.setProperty('--y', `${y.toFixed(1)}px`);
  }

  const { bots, acordar, desligar } = animarBots(lista, {
    salto: () => 300,
    olha() {
      const { left, width } = lista.getBoundingClientRect();
      return { x: left + width * 0.62, y: frase().getBoundingClientRect().top + 70 };
    },
    movimento: {
      avancar(_dt, agora) {
        if (!saida) return false;
        const passou = agora - saida.quando;
        const y = (saida.y - frase().offsetTop) * (1 - suaviza(passou / VIAGEM));
        acompanhar();
        por(y);
        // Num aparelho lento, a transição do estilo começa bem depois do clique.
        if (passou < TROCA || lista.getAnimations().length > 0) return true;
        saida = undefined;
        acompanhando = false;
        return false;
      },
      terminar() {
        saida = undefined;
        por(0);
      },
    },
  });

  // Se o movimento foi interrompido, a lista ainda termina de abrir sozinha.
  lista.addEventListener(
    'transitionend',
    ({ target }) => {
      if (target !== lista) return;
      acompanhar();
      acompanhando = false;
    },
    { signal: fim.signal },
  );
  // Quem rola ou usa o teclado no meio da troca vai para onde quer. O gesto que abre a frase vem
  // antes do chegar, e a repetição da tecla ainda segurada não conta.
  const soltar = (gesto: Event) => {
    if (!(gesto instanceof KeyboardEvent && gesto.repeat)) acompanhando = false;
  };
  for (const gesto of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
    addEventListener(gesto, soltar, { signal: fim.signal, passive: true });

  return {
    sair() {
      saida = { y: frase().offsetTop + distancia, quando: performance.now() };
    },
    chegar() {
      if (!saida) return;
      acompanhando = true;
      bots[0]?.pular(560);
      acordar();
      // Sem movimento, a troca já terminou aqui.
      if (!saida) acompanhar();
    },
    desligar() {
      acompanhando = false;
      fim.abort();
      desligar();
    },
  };
}

/** A etiqueta, a explicação e os botões sobem um depois do outro, e a cena com eles. */
export function subirPartes(painel: HTMLElement): () => void {
  if (semMovimento()) return () => {};
  const partes = painel.querySelectorAll('.servicos-texto > *, .servicos-cena > *');
  return ateOFim(
    [...partes].map((parte, i) =>
      parte.animate([{ opacity: 0, transform: 'translateY(18px)' }, {}], {
        duration: 380,
        delay: 170 + i * 70,
        easing: CHEGAR,
        fill: 'backwards',
      }),
    ),
  );
}
