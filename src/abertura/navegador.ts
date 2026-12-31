// A abertura (R-19): o nome em tela cheia, e a cor que fecha até virar o disco do topo. Este script
// é só dela e roda no <head>, antes da primeira pintura: por isso não é um módulo nem espera o React, e
// só pode importar o que mais nenhum script do site importa, que o build põe dentro dele. O nome já está
// no HTML, escondido até este script pôr o data-abertura.

import { PRAZO_DA_FONTE } from './prazo';

/** O toque é o click, e não o apertar: se a abertura saísse antes, o clique cairia no que está embaixo. */
const ENCERRAM = ['click', 'keydown', 'wheel', 'touchmove', 'scroll'];

const raiz = document.documentElement;

const [navegacao] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
const recarregou = navegacao?.type === 'reload';

/** A medida do disco só vale com o HTML inteiro. */
const htmlPronto = () =>
  new Promise<unknown>((pronto) => {
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', pronto);
    else pronto(undefined);
  });

/**
 * Quem recarrega recomeça do topo, em qualquer ponto da página e com qualquer endereço. O navegador só
 * devolve a pessoa ao lugar até a página acabar de carregar: depois disso, ou se ela sair antes, ele
 * volta a guardar o lugar, para o voltar e o avançar.
 */
function recomecarDoTopo() {
  const guardarLugar = () => {
    history.scrollRestoration = 'auto';
  };
  history.scrollRestoration = 'manual';
  addEventListener('load', () => requestAnimationFrame(guardarLugar));
  addEventListener('pagehide', guardarLugar);
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
}

/** Pede todas as animações de uma vez, cada uma com a sua hora. Os tempos são os do protótipo. */
function mover(): Animation[] {
  const [abertura, nome, disco] = ['.abertura', '.abertura p', '.topo-disco'].map((seletor) =>
    document.querySelector(seletor),
  );
  if (!abertura || !nome || !disco) return [];
  const { left, top, width } = disco.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + width / 2];
  const ateOCanto = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const circulo = (raio: number) => ({ clipPath: `circle(${raio}px at ${x}px ${y}px)` });
  const animar = (
    alvo: Element,
    quadros: Keyframe[],
    delay: number,
    duration: number,
    easing?: string,
  ) => alvo.animate(quadros, { delay, duration, easing, fill: 'both' });

  return [
    ...[...nome.querySelectorAll('i')].map((letra, i) =>
      animar(letra, [{}, { transform: 'none' }], i * 32, 420, 'cubic-bezier(.2,.9,.25,1)'),
    ),
    animar(nome, [{}, { opacity: 0, transform: 'scale(.9)' }], 928, 240, 'ease-in'),
    animar(
      abertura,
      [circulo(ateOCanto), circulo(width / 2)],
      1048,
      720,
      'cubic-bezier(.6,0,.15,1)',
    ),
    animar(abertura, [{}, { opacity: 0 }], 1768, 200),
  ];
}

function abrir() {
  const fim = new AbortController();
  const { signal } = fim;
  let animacoes: Animation[] = [];

  function terminar() {
    if (signal.aborted) return;
    fim.abort();
    delete raiz.dataset.abertura;
    animacoes.forEach((animacao) => animacao.cancel());
    dispatchEvent(new Event('fim-da-abertura'));
  }

  async function correr() {
    const prazo = setTimeout(terminar, PRAZO_DA_FONTE);
    await Promise.all([htmlPronto(), document.fonts.load('900 1em Figtree')]);
    clearTimeout(prazo);
    if (signal.aborted) return;
    animacoes = mover();
    await Promise.all(animacoes.map(({ finished }) => finished));
  }

  if (recarregou) recomecarDoTopo();
  raiz.dataset.abertura = '';
  for (const nome of ENCERRAM)
    addEventListener(nome, terminar, { signal, capture: true, passive: true });
  // O primeiro quadro só vem com o estilo pronto e a aba à vista: é aí que a pessoa começa a ver.
  requestAnimationFrame(() => void correr().then(terminar, terminar));
}

/** Quem volta, avança ou vem de outra página do site, como na troca de idioma, já viu a abertura. */
const jaViu =
  navegacao?.type === 'back_forward' || document.referrer.startsWith(`${location.origin}/`);
// Recarregar mostra sempre: o endereço e a origem ainda são os de antes.
const mostra = recarregou || (!location.hash && !jaViu);
if (mostra && !matchMedia('(prefers-reduced-motion: reduce)').matches) abrir();
