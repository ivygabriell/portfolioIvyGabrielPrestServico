// O que se move em Dúvidas (R-21): o bot, que pula para o canto da pergunta aberta, e a resposta, que
// sobe palavra por palavra. Os tempos e as distâncias são os do protótipo.
import { animarBots } from '../../movimento/bots';
import { suaviza } from '../../movimento/contas';
import { CHEGAR, ateOFim, semMovimento } from '../../movimento/entrada';
import { emLista } from './segurar';

interface Ponto {
  x: number;
  y: number;
}

const DURACAO_DO_PULO = 560;
const ALTURA_DO_PULO = 46;

/** Onde o bot está no caminho, com o avanço de 0 a 1: vai de um canto ao outro por cima. */
export function noArco(de: Ponto, ate: Ponto, avanco: number): Ponto {
  const parte = suaviza(avanco);
  return {
    x: de.x + (ate.x - de.x) * parte,
    y: de.y + (ate.y - de.y) * parte - Math.sin(Math.PI * avanco) * ALTURA_DO_PULO,
  };
}

/** O canto de baixo da pergunta aberta. A entrada dos blocos os desloca, e estas medidas a ignoram. */
function cantoDaAberta(quadro: HTMLElement): Ponto {
  const aberta = quadro.querySelector<HTMLElement>('.duvida[data-aberta]');
  if (!aberta) throw new Error('Dúvidas ficou sem nenhuma pergunta aberta.');
  const [aDireita, embaixo] = emLista() ? [38, 10] : [48, 16];
  return {
    x: aberta.offsetLeft + aberta.offsetWidth - aDireita,
    y: aberta.offsetTop + aberta.offsetHeight - embaixo,
  };
}

/** Põe o bot na pergunta aberta e o mantém lá. Chame num efeito, e desligue ao desmontar. */
export function ligarBot(quadro: HTMLElement) {
  const elemento = quadro.querySelector<HTMLElement>('.bot');
  let lugar = cantoDaAberta(quadro);
  let pulo: { de: Ponto; inicio: number } | undefined;

  function pisar(ponto: Ponto) {
    lugar = ponto;
    elemento?.style.setProperty('--x', `${ponto.x.toFixed(1)}px`);
    elemento?.style.setProperty('--y', `${ponto.y.toFixed(1)}px`);
  }
  const pisarNaAberta = () => pisar(cantoDaAberta(quadro));

  const animados = animarBots(quadro, {
    olha: () => {
      const { left = 0, top = 0 } = elemento?.getBoundingClientRect() ?? {};
      return { x: left - 160, y: top - 70 };
    },
    movimento: {
      avancar(_dt, agora) {
        const canto = cantoDaAberta(quadro);
        const avanco = pulo ? Math.max(0, agora - pulo.inicio) / DURACAO_DO_PULO : 1;
        if (pulo && avanco < 1) {
          pisar(noArco(pulo.de, canto, avanco));
          return true;
        }
        // Parado, ele também segue o bloco, que ainda pode estar mudando de tamanho.
        pisar(canto);
        if (pulo) animados.bots[0]?.amassar(5);
        pulo = undefined;
        return false;
      },
      terminar() {
        pulo = undefined;
        pisarNaAberta();
      },
    },
  });
  pisarNaAberta();
  // Com o laço parado, só isto acompanha os blocos: a janela que muda, a fonte que chega depois.
  // No pulo, o próprio passo já mede o canto.
  const tamanhos = new ResizeObserver(() => {
    if (!pulo) pisarNaAberta();
  });
  quadro.querySelectorAll('.duvida').forEach((bloco) => tamanhos.observe(bloco));

  return {
    irParaAberta() {
      pulo = { de: lugar, inicio: performance.now() };
      animados.bots[0]?.amassar(-3);
      animados.acordar();
    },
    desligar() {
      tamanhos.disconnect();
      animados.desligar();
    },
  };
}

/**
 * A resposta sobe palavra por palavra. As palavras só ficam separadas durante o movimento; a volta o
 * termina e devolve o texto inteiro.
 */
export function subirPalavras(resposta: HTMLElement): () => void {
  if (semMovimento()) return () => {};
  const inteiro = [...resposta.childNodes];
  const palavras = resposta.textContent.split(' ').map((texto) => {
    const palavra = document.createElement('span');
    palavra.className = 'duvida-palavra';
    palavra.textContent = texto;
    return palavra;
  });
  resposta.replaceChildren(
    ...palavras.flatMap((palavra, i) => (i === 0 ? [palavra] : [' ', palavra])),
  );
  const animacoes = palavras.map((palavra, i) =>
    palavra.animate(
      { opacity: [0, 1], transform: ['translateY(60%)', 'none'] },
      {
        duration: 320,
        delay: 230 + Math.min(i * 16, 320),
        easing: CHEGAR,
        fill: 'backwards',
      },
    ),
  );
  return ateOFim(animacoes, () => resposta.replaceChildren(...inteiro));
}
