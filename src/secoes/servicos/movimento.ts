// O que se move em Serviços (R-21, R-08): o bot, que pula até a frase tocada, e o texto dela, que sobe
// parte por parte quando ela abre. Os tempos e as distâncias são os do protótipo. Chega depois da abertura.
import { animarBots } from '../../movimento/bots';
import { suaviza } from '../../movimento/contas';
import { CHEGAR, ateOFim, semMovimento } from '../../movimento/entrada';

/** A viagem do bot e a abertura no estilo, com uma folga, em milissegundos. */
const VIAGEM = 480;
const TROCA = 560;

/** A etiqueta, a explicação e os botões sobem um depois do outro, e a cena com eles. */
function subirPartes(lista: HTMLElement): () => void {
  if (semMovimento()) return () => {};
  const partes = lista.querySelectorAll(
    '.servicos-aberto[data-atual] :is(.servicos-texto, .servicos-cena) > *',
  );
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

/**
 * O bot que vai até a frase tocada, e fica nela também se ela fechar. O estilo já o põe no lugar dela:
 * o --y é só a distância que falta. Chame o sair antes de trocar a frase, e o chegar depois de a tela
 * mudar: a volta dele termina a subida do texto.
 */
export function ligarServicos(lista: HTMLElement) {
  let distancia = 0;
  let saida: { y: number; quando: number } | undefined;

  const frase = () => lista.querySelector<HTMLElement>('.servicos-item[data-atual] h3') ?? lista;
  /** Enquanto entra, o item se desloca, e o navegador passa a medir a frase a partir dele. */
  function altoDaFrase() {
    const { offsetTop, offsetParent } = frase();
    return offsetParent instanceof HTMLElement && offsetParent.matches('.servicos-item')
      ? offsetParent.offsetTop + offsetTop
      : offsetTop;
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
        por((saida.y - altoDaFrase()) * (1 - suaviza(passou / VIAGEM)));
        // Num aparelho lento, a transição do estilo começa bem depois do clique.
        if (passou < TROCA || lista.getAnimations().length > 0) return true;
        saida = undefined;
        return false;
      },
      terminar() {
        saida = undefined;
        por(0);
      },
    },
  });

  return {
    sair() {
      saida = { y: altoDaFrase() + distancia, quando: performance.now() };
    },
    chegar() {
      bots[0]?.pular(560);
      acordar();
      return subirPartes(lista);
    },
    desligar,
  };
}
