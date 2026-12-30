import { parteAVista, rolouRapido } from './contas';
import { chegouEm } from './depois';

/** Quanto tempo depois da última rolagem rápida a página conta como calma. */
const ACALMAR = 170;
/** Os avisos de rolagem mais juntos que isto contam como um só. */
const INTERVALO = 8;

/** Com a tela ampliada pelos dedos, o innerHeight é só o pedaço ampliado. */
const alturaDaTela = () => Math.max(innerHeight, document.documentElement.clientHeight);

/**
 * Começa uma cena que anda sozinha, uma vez, quando ela está à vista e a rolagem acalmou. Quem
 * passa direto não gasta a cena. Com movimento reduzido ela não começa: o desenho parado, no CSS,
 * já é o final. Chame num efeito; a volta desliga.
 */
export function quandoCalma(cena: Element, comecar: () => void, visivel = 0.5): () => void {
  const fim = new AbortController();
  const { signal } = fim;
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
  let naTela = false;
  // A rolagem que pediu este código já passou, e ninguém a mediu aqui: conta como rápida.
  let ultimaRapida = chegouEm;
  let anterior = { y: scrollY, quando: performance.now() };
  let espera: ReturnType<typeof setTimeout> | undefined;

  const observador = new IntersectionObserver(
    (entradas) => {
      naTela = entradas.at(-1)?.isIntersecting ?? naTela;
      conferir();
    },
    { threshold: [0, visivel] },
  );

  function desligar() {
    fim.abort();
    observador.disconnect();
    clearTimeout(espera);
  }

  function conferir() {
    clearTimeout(espera);
    // No Firefox e no WebKit, um aviso do observador ainda pode chegar depois do disconnect.
    if (signal.aborted) return;
    if (!naTela || document.hidden || reduzido.matches) return;
    const falta = ultimaRapida + ACALMAR - performance.now();
    if (falta > 0) {
      espera = setTimeout(conferir, falta);
      return;
    }
    if (parteAVista(cena.getBoundingClientRect(), alturaDaTela()) < visivel) return;
    desligar();
    comecar();
  }

  function rolar() {
    const quando = performance.now();
    const ms = quando - anterior.quando;
    if (rolouRapido(scrollY - anterior.y, Math.max(ms, INTERVALO), alturaDaTela()))
      ultimaRapida = quando;
    if (ms >= INTERVALO) anterior = { y: scrollY, quando };
    conferir();
  }

  observador.observe(cena);
  addEventListener('scroll', rolar, { signal, passive: true });
  // Ao girar o celular, a cena pode passar a caber sem ninguém rolar.
  addEventListener('resize', conferir, { signal });
  document.addEventListener('visibilitychange', conferir, { signal });
  reduzido.addEventListener('change', conferir, { signal });
  return desligar;
}
