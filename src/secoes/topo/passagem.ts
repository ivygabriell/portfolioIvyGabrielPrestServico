import { quandoCalma } from '../../movimento/calma';

/** Quanto tempo cada serviço fica à vista, em milissegundos. */
const PASSO = 3400;

/**
 * Passa uma vez por todos: chama o mostrar com 1, 2, 3… até a última volta, que é a do estado final, e
 * não recomeça. Só começa com a seção à vista e a rolagem calma, e espera enquanto a pessoa está em
 * outra parte da página ou em outra aba. O movimento reduzido ligado no meio leva direto ao final.
 * Devolve o que a para onde está.
 */
export function passarUmaVez(secao: Element, voltas: number, mostrar: (volta: number) => void) {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
  let relogio: ReturnType<typeof setInterval> | undefined;
  let volta = 0;

  const desligarEspera = quandoCalma(secao, () => {
    relogio = setInterval(avancar, PASSO);
    reduzido.addEventListener('change', irAoFinal);
  });

  function parar() {
    desligarEspera();
    clearInterval(relogio);
    reduzido.removeEventListener('change', irAoFinal);
  }

  function avancar() {
    const { top, bottom } = secao.getBoundingClientRect();
    if (document.hidden || bottom <= 0 || top >= innerHeight) return;
    volta += 1;
    if (volta === voltas) parar();
    mostrar(volta);
  }

  function irAoFinal() {
    if (!reduzido.matches) return;
    parar();
    mostrar(voltas);
  }

  return parar;
}
