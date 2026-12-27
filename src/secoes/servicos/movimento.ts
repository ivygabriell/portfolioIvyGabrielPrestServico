import { animarBots } from '../../movimento/bots';
import { suaviza } from '../../movimento/contas';

/** A viagem do bot e a abertura do serviço no estilo, com uma folga, em milissegundos. */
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

  const frase = () => lista.querySelector<HTMLElement>('.servicos-aberto h3') ?? lista;
  const acompanhar = (topo: number) => {
    if (topo < FOLGA) scrollBy({ top: topo - FOLGA, behavior: 'instant' });
  };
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
        const { offsetTop } = frase();
        // O serviço de cima, ao fechar, pode levar a frase para fora da tela.
        const { top } = frase().getBoundingClientRect();
        por((saida.y - offsetTop) * (1 - suaviza(passou / VIAGEM)));
        acompanhar(top);
        if (passou >= TROCA) saida = undefined;
        return saida !== undefined;
      },
      terminar() {
        saida = undefined;
        por(0);
      },
    },
  });

  return {
    sair() {
      saida = { y: frase().offsetTop + distancia, quando: performance.now() };
    },
    chegar() {
      if (!saida) return;
      bots[0]?.pular(560);
      acordar();
      // Sem movimento, a troca já terminou aqui.
      if (!saida) acompanhar(frase().getBoundingClientRect().top);
    },
    desligar,
  };
}
