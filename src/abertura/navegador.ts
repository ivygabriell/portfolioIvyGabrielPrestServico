// A abertura (R-19): o nome em tela cheia, e a cor que fecha até virar o disco do topo, que no celular é
// um cartão. Este script é só dela e roda no <head>, antes da primeira pintura: por isso não é um módulo
// nem espera o React, e só pode importar o que mais nenhum script do site importa, que o build põe dentro
// dele. O nome já está no HTML, escondido até este script pôr o data-abertura.

import { PRAZO_DA_FONTE } from './prazo';

/** O toque é o click, e não o apertar: se a abertura saísse antes, o clique cairia no que está embaixo. */
const ENCERRAM = ['click', 'keydown', 'wheel', 'touchmove'];

const raiz = document.documentElement;

const [navegacao] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
const recarregou = navegacao?.type === 'reload';

/** A medida do disco só vale com o HTML inteiro. */
const htmlPronto = () =>
  new Promise<unknown>((pronto) => {
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', pronto);
    else pronto(undefined);
  });

const irAoTopo = () => scrollTo({ top: 0, behavior: 'instant' });

/**
 * Quem recarrega recomeça do topo, em qualquer ponto da página e com qualquer endereço. Pede ao navegador
 * que não devolva a pessoa ao lugar e, até a página carregar ou a pessoa interagir, desfaz a volta: o
 * Chromium a devolve mesmo assim, no primeiro quadro. Depois da abertura, desfaz só a primeira rolagem: se
 * um arquivo trava, o load não vem, e quem usa a barra ou o VoiceOver ficaria preso no topo. O sinal avisa
 * quando isso acaba.
 */
function recomecarDoTopo(): AbortSignal {
  const fim = new AbortController();
  const { signal } = fim;
  const acabar = () => fim.abort();
  const guardarOLugar = () => (history.scrollRestoration = 'auto');
  history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  const ouvir = { signal, capture: true, passive: true };
  addEventListener('scroll', irAoTopo, ouvir);
  addEventListener('fim-da-abertura', () => addEventListener('scroll', acabar, ouvir), ouvir);
  for (const nome of ENCERRAM) addEventListener(nome, acabar, ouvir);
  addEventListener('load', () =>
    requestAnimationFrame(() => {
      guardarOLugar();
      acabar();
    }),
  );
  // Quem sai antes de a página carregar também volta ao lugar: o Firefox o guarda logo depois deste aviso.
  addEventListener('pagehide', guardarOLugar);
  return signal;
}

/** A cor, da tela inteira até a forma do disco do topo: um círculo ou, no celular, um cartão. */
function fecharNoDisco(abertura: Element, disco: Element): Keyframe[] {
  const { left, top, right, bottom, width } = disco.getBoundingClientRect();
  const { borderRadius } = getComputedStyle(disco);
  // Os cantos do círculo são em porcentagem.
  if (borderRadius.endsWith('px')) {
    const tela = abertura.getBoundingClientRect();
    const lados = [top, tela.right - right, tela.bottom - bottom, left].map((lado) => `${lado}px`);
    return [
      { clipPath: 'inset(0px round 0px)' },
      { clipPath: `inset(${lados.join(' ')} round ${borderRadius})` },
    ];
  }
  const [x, y] = [left + width / 2, top + width / 2];
  const ateOCanto = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  return [ateOCanto, width / 2].map((raio) => ({
    clipPath: `circle(${raio}px at ${x}px ${y}px)`,
  }));
}

/** Pede todas as animações de uma vez, cada uma com a sua hora. Os tempos são os do protótipo. */
function mover(): Animation[] {
  const [abertura, nome, disco] = ['.abertura', '.abertura p', '.topo-disco'].map((seletor) =>
    document.querySelector(seletor),
  );
  if (!abertura || !nome || !disco) return [];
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
    animar(abertura, fecharNoDisco(abertura, disco), 1048, 720, 'cubic-bezier(.6,0,.15,1)'),
    animar(abertura, [{}, { opacity: 0 }], 1768, 200),
  ];
}

function abrir() {
  const fim = new AbortController();
  const { signal } = fim;
  const ouvir = { signal, capture: true, passive: true };
  let animacoes: Animation[] = [];
  const recomeco = recarregou ? recomecarDoTopo() : AbortSignal.abort();

  function terminar() {
    if (signal.aborted) return;
    fim.abort();
    delete raiz.dataset.abertura;
    animacoes.forEach((animacao) => animacao.cancel());
    dispatchEvent(new Event('fim-da-abertura'));
  }

  async function correr() {
    const pronta = Promise.all([htmlPronto(), document.fonts.load('900 1em Figtree')]);
    const chegou = await Promise.race([
      pronta.then(() => true),
      new Promise<boolean>((passou) => setTimeout(passou, PRAZO_DA_FONTE, false)),
    ]).catch(() => false);
    // Quem recarrega vê o nome sempre: sem a Figtree, ele sobe na fonte de reserva, como o resto da página.
    if (signal.aborted || !(chegou || recarregou)) return;
    // O disco é medido no lugar em que a pessoa vai vê-lo.
    if (!recomeco.aborted) irAoTopo();
    animacoes = mover();
    await Promise.all(animacoes.map(({ finished }) => finished));
  }

  raiz.dataset.abertura = '';
  for (const nome of ENCERRAM) addEventListener(nome, terminar, ouvir);
  // Até a página recarregada acabar de carregar, quem rola é o navegador, e não a pessoa.
  addEventListener('scroll', () => recomeco.aborted && terminar(), ouvir);
  // O primeiro quadro só vem com o estilo pronto e a aba à vista: é aí que a pessoa começa a ver.
  requestAnimationFrame(() => void correr().then(terminar, terminar));
}

const voltou = navegacao?.type === 'back_forward';
// Idem para o WebKit, que só olha isto na volta, e não na saída.
if (voltou) history.scrollRestoration = 'auto';

// Quem volta ou vem de outra página do site, como na troca de idioma, já viu a abertura. Recarregar a
// mostra sempre: o endereço e a origem ainda são os de quando a pessoa chegou.
const jaViu = voltou || document.referrer.startsWith(`${location.origin}/`);
const mostra = recarregou || (!location.hash && !jaViu);
if (mostra && !matchMedia('(prefers-reduced-motion: reduce)').matches) abrir();
