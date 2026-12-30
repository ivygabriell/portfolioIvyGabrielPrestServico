// A abertura (R-19): o nome em tela cheia, e a cor que fecha até virar o disco do topo. Este script
// é só dela e roda no <head>, antes da primeira pintura: por isso não é um módulo nem espera o React, e
// não pode importar nada. O nome já está no HTML, escondido até este script pôr o data-abertura.

/** Quanto a página espera a fonte, em milissegundos. Com o movimento, a abertura fica em até 2,5 s. */
const PRAZO_DA_FONTE = 500;
/** O toque é o click, e não o apertar: se a abertura saísse antes, o clique cairia no que está embaixo. */
const ENCERRAM = ['click', 'keydown', 'wheel', 'touchmove', 'scroll'];

const raiz = document.documentElement;

const htmlPronto = () =>
  new Promise<unknown>((pronto) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pronto);
    else pronto(undefined);
  });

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
    raiz.dataset.abertura = '';
    animacoes = mover();
    await Promise.all(animacoes.map(({ finished }) => finished));
  }

  // Quem recarrega ou volta pode estar no meio da página, e o navegador só devolve o lugar depois do
  // primeiro quadro: até lá, a cor é a da página. Se ele devolve, a rolagem encerra a abertura.
  const [navegacao] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  raiz.dataset.abertura = /^[rb]/.test(navegacao?.type ?? '') ? 'espera' : '';
  for (const nome of ENCERRAM)
    addEventListener(nome, terminar, { signal, capture: true, passive: true });
  // O primeiro quadro só vem com o estilo pronto e a aba à vista: é aí que a pessoa começa a ver.
  requestAnimationFrame(() => void correr().then(terminar, terminar));
}

// Quem vem de outra página do site, como na troca de idioma, já viu a abertura.
const jaViu = document.referrer.startsWith(`${location.origin}/`);
if (!location.hash && !jaViu && !matchMedia('(prefers-reduced-motion: reduce)').matches) abrir();

// Só para o TypeScript: o build o tira, e o script sai sem import nem export.
export {};
