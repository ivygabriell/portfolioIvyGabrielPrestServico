// O que se move em Dúvidas (R-21): o bot, que pula para o canto da pergunta aberta, e a resposta, que
// sobe palavra por palavra. Os tempos e as distâncias são os do protótipo.
import { animarBots } from '../../movimento/bots';
import { suaviza } from '../../movimento/contas';
import { CHEGAR, ateOFim, semMovimento } from '../../movimento/entrada';

interface Ponto {
  x: number;
  y: number;
}

const DURACAO_DO_PULO = 560;
const ALTURA_DO_PULO = 46;
/** Um pouco mais que a transição da altura, que está em duvidas.css. */
const DURACAO_DA_ABERTURA = 700;

/** Abaixo desta largura, as perguntas ficam em lista, como em duvidas.css. */
const emLista = () => innerWidth < 900;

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

/**
 * No celular, a resposta que fecha acima puxaria a pergunta tocada para fora da tela. A página rola
 * junto, antes de cada desenho, só o quanto o bloco mudou de lugar: outra rolagem segue o caminho
 * dela. Quando a pessoa rola, a compensação para, porque ela interromperia o embalo do dedo.
 */
function segurarNaTela(signal: AbortSignal) {
  const raiz = document.documentElement;
  let presa: { bloco: HTMLElement; lugar: number } | undefined;
  let prazo: ReturnType<typeof setTimeout> | undefined;
  const soltar = () => {
    clearTimeout(prazo);
    presa = undefined;
    raiz.style.removeProperty('overflow-anchor');
  };
  for (const nome of ['wheel', 'touchmove', 'keydown'])
    addEventListener(nome, soltar, { signal, passive: true });
  signal.addEventListener('abort', soltar);

  return {
    segurar(bloco: HTMLElement) {
      soltar();
      if (!emLista()) return;
      presa = { bloco, lugar: bloco.offsetTop };
      // Alguns navegadores já compensam sozinhos, às vezes por outro bloco: os dois somariam.
      raiz.style.setProperty('overflow-anchor', 'none');
      prazo = setTimeout(soltar, DURACAO_DA_ABERTURA);
    },
    acompanhar() {
      if (!presa) return;
      const top = presa.bloco.offsetTop - presa.lugar;
      presa.lugar += top;
      if (top !== 0) scrollBy({ top, behavior: 'instant' });
    },
  };
}

/**
 * O WebKit segura a rolagem por um bloco à vista. A entrada desloca os blocos, e a página ia junto, até
 * 26 px. Só enquanto eles entram, nenhum serve de âncora: depois, ela protege quem está lendo. O sinal
 * do começo é o data-espera, que sai dos blocos quando a animação deles começa. Quem confere no
 * navegador é "sem mexer na rolagem", em conversa.spec.ts (#116).
 */
function soltarNaEntrada(quadro: HTMLElement, signal: AbortSignal) {
  let entrando = 0;
  const devolver = () => quadro.style.removeProperty('overflow-anchor');
  const esperas = new MutationObserver((mudancas) => {
    const animacoes = mudancas.flatMap(({ target }) =>
      target instanceof HTMLElement && target.dataset.espera === undefined
        ? target.getAnimations()
        : [],
    );
    if (animacoes.length === 0) return;
    entrando += 1;
    quadro.style.setProperty('overflow-anchor', 'none');
    // Também acaba quando a entrada é cancelada.
    void Promise.allSettled(animacoes.map(({ finished }) => finished)).then(() => {
      entrando -= 1;
      if (entrando === 0) devolver();
    });
  });
  esperas.observe(quadro, { subtree: true, attributeFilter: ['data-espera'] });
  signal.addEventListener('abort', () => {
    esperas.disconnect();
    devolver();
  });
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
  const fim = new AbortController();
  const { segurar, acompanhar } = segurarNaTela(fim.signal);
  soltarNaEntrada(quadro, fim.signal);
  const tamanhos = new ResizeObserver(() => {
    acompanhar();
    if (!pulo) pisarNaAberta();
  });
  quadro.querySelectorAll('.duvida').forEach((bloco) => tamanhos.observe(bloco));

  return {
    /** Chame no toque, antes de a tela mudar, com o bloco tocado. */
    segurar,
    irParaAberta() {
      pulo = { de: lugar, inicio: performance.now() };
      animados.bots[0]?.amassar(-3);
      animados.acordar();
    },
    desligar() {
      fim.abort();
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
