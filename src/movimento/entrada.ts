// A entrada dos blocos e o que ela divide com as letras (R-21, R-14). O contrato está no LEIA.md.
import { acompanharAperto } from './aperto';
import './movimento.css';

/** A curva de tudo o que entra, no protótipo. */
export const CHEGAR = 'cubic-bezier(0.2, 0.9, 0.25, 1)';

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)');
export const semMovimento = () => reduzido().matches;

/**
 * Espera as animações acabarem e desfaz o que foi montado para elas. Se a pessoa reduz o movimento,
 * imprime ou muda a largura no meio, ou se quem chamou usa a volta, vai direto ao fim.
 */
export function ateOFim(animacoes: Animation[], desfazer = () => {}): () => void {
  const fim = new AbortController();
  const { signal } = fim;
  const largura = innerWidth;
  const terminar = () => {
    if (signal.aborted) return;
    fim.abort();
    animacoes.forEach((animacao) => animacao.cancel());
    desfazer();
  };
  reduzido().addEventListener('change', terminar, { signal });
  addEventListener('beforeprint', terminar, { signal });
  // No celular, a barra do navegador muda só a altura, e as letras continuam no lugar.
  addEventListener('resize', () => innerWidth !== largura && terminar(), { signal });
  void Promise.allSettled(animacoes.map(({ finished }) => finished)).then(terminar);
  return terminar;
}

interface Entrada {
  /** O que espera transparente. */
  partes: HTMLElement[];
  /** Quanto do alvo precisa estar à vista para começar, de 0 a 1. O mais alto que a tela conta por ela. */
  visivel: number;
  /** Começa as animações e devolve como terminá-las. */
  mover: () => () => void;
}

/**
 * Quanto do alvo está à vista, só com as medidas do observador: com a tela ampliada pelos dedos, o
 * innerHeight é menor que a janela dele.
 */
function parteObservada(entrada: IntersectionObserverEntry) {
  const { intersectionRect, boundingClientRect, rootBounds } = entrada;
  const maximo = Math.min(boundingClientRect.height, rootBounds?.height ?? Infinity);
  return maximo > 0 ? intersectionRect.height / maximo : 0;
}

/**
 * Esconde as partes enquanto o alvo está fora da tela e as move uma vez, quando ele chega. O que já
 * está à vista quando o script roda fica como está: esconder ali faria a página piscar.
 */
export function entrarUmaVez(alvo: HTMLElement, { partes, visivel, mover }: Entrada): () => void {
  if (semMovimento()) return () => {};
  const fim = new AbortController();
  let esperando = false;
  let mostrou = false;
  let parar = () => {};

  const mostrar = () => {
    mostrou = true;
    observador.disconnect();
    partes.forEach((parte) => delete parte.dataset.espera);
  };
  const terminar = () => {
    fim.abort();
    mostrar();
    parar();
  };
  const observador = new IntersectionObserver(
    (entradas) => {
      const ultima = entradas.at(-1);
      // No Firefox e no WebKit, um aviso do observador ainda pode chegar depois do disconnect.
      if (!ultima || mostrou) return;
      const { isIntersecting } = ultima;
      if (!esperando && !isIntersecting) {
        esperando = true;
        partes.forEach((parte) => (parte.dataset.espera = ''));
      } else if (!esperando || (isIntersecting && semMovimento())) terminar();
      else if (isIntersecting && parteObservada(ultima) >= visivel) {
        mostrar();
        parar = mover();
      }
    },
    // Em passos: metade de uma tela pode ser bem menos que metade de um título muito alto.
    { threshold: Array.from({ length: 11 }, (_, i) => (i / 10) * visivel) },
  );
  observador.observe(alvo);
  // Quem chega pelo teclado precisa ver onde está o foco, sem esperar o movimento. O clique também dá
  // foco, mas ali o link pularia de baixo do ponteiro, e o clique se perderia.
  const focar = ({ target }: FocusEvent) => {
    if (target instanceof Element && target.matches(':focus-visible')) terminar();
  };
  alvo.addEventListener('focusin', focar, { signal: fim.signal });
  return terminar;
}

/** O React só chama com null o ref que não devolve como desligar, mas o tipo dele pede os dois. */
export const comoRef =
  (ligar: (elemento: HTMLElement) => () => void) => (elemento: HTMLElement | null) =>
    elemento ? ligar(elemento) : () => {};

/** Quanto a entrada fica parada, no máximo, por um aperto. */
const PRAZO_DA_PAUSA = 600;

/** Para a entrada da parte onde a pessoa a vê, sem que ela ande nem volte. */
function pausarNoLugar(parte: HTMLElement, animacao: Animation) {
  const altura = () => parte.getBoundingClientRect().top;
  const vista = altura();
  const { currentTime } = animacao;
  // Só a pausa ainda andaria um quadro, e o link sairia de baixo do ponteiro.
  animacao.pause();
  animacao.currentTime = currentTime;
  // O Firefox arredonda o currentTime, e a parte muda menos de meio pixel: ali não há o que corrigir.
  if (Math.abs(altura() - vista) < 0.5) return;
  // O WebKit desenha também entre os quadros, e o currentTime dele é o do último: a parte voltaria até
  // 14 px. O que falta é o tempo desde esse quadro. No fim exato, o play recomeçaria a entrada.
  const desdeOQuadro = performance.now() - Number(document.timeline.currentTime);
  const fim = Number(animacao.effect?.getComputedTiming().endTime);
  animacao.currentTime = Math.min(Number(currentTime) + desdeOQuadro, fim - 1);
}

/** Para a entrada das partes enquanto a pessoa aperta o grupo. A volta desliga. */
function pararNoAperto(
  grupo: HTMLElement,
  entradas: { parte: HTMLElement; animacao: Animation }[],
): () => void {
  const paradas: Animation[] = [];
  const apertar = () => {
    const andando = entradas.filter(({ animacao }) => animacao.playState === 'running');
    andando.forEach(({ parte, animacao }) => pausarNoLugar(parte, animacao));
    paradas.push(...andando.map(({ animacao }) => animacao));
  };
  const soltar = () => paradas.splice(0).forEach((animacao) => animacao.play());
  return acompanharAperto(grupo, { apertar, soltar, prazo: PRAZO_DA_PAUSA });
}

/** Os filhos do grupo entram um depois do outro. Use como ref: `<ul ref={blocosEmSequencia}>`. */
export const blocosEmSequencia = comoRef((grupo) => {
  const partes = [...grupo.children].filter((filho) => filho instanceof HTMLElement);
  const subir = (parte: HTMLElement, i: number) =>
    parte.animate([{ opacity: 0, transform: 'translateY(26px)', offset: 0 }], {
      duration: 480,
      delay: Math.min(i * 45, 400),
      easing: CHEGAR,
      fill: 'backwards',
    });
  const mover = () => {
    // O CSS tira o grupo das referências da rolagem: os blocos saem do lugar, e a página iria junto.
    grupo.dataset.entrando = '';
    const entradas = partes.map((parte, i) => ({ parte, animacao: subir(parte, i) }));
    const soltarAperto = pararNoAperto(grupo, entradas);
    const animacoes = entradas.map(({ animacao }) => animacao);
    return ateOFim(animacoes, () => {
      soltarAperto();
      delete grupo.dataset.entrando;
    });
  };
  // No primeiro pixel: uma lista mais alta que a tela nunca mostraria uma parte grande dela.
  const terminar = entrarUmaVez(grupo, { partes, visivel: 0, mover });
  // Quem aperta um bloco que ainda espera já está em cima dele: se a entrada começasse antes de a pessoa
  // soltar, ela o tiraria de baixo do ponteiro.
  const fim = new AbortController();
  const apertar = ({ button }: PointerEvent) => {
    if (button === 0 && partes.some(({ dataset }) => dataset.espera !== undefined)) terminar();
  };
  grupo.addEventListener('pointerdown', apertar, { signal: fim.signal });
  return () => {
    fim.abort();
    terminar();
  };
});
