/** Quanto tempo cada serviço fica à vista, em milissegundos. */
const PASSO = 3400;

/**
 * Passa uma vez por todos: chama o mostrar com 1, 2, 3… até a última volta, que é a do estado final, e
 * não recomeça. O relógio começa ao ligar, e a passagem espera enquanto a pessoa está em outra parte
 * da página ou em outra aba. Com movimento reduzido ela não anda; se a pessoa o desliga depois,
 * começa. Ligado no meio, ele leva direto ao final. Devolve o que a para onde está.
 */
export function passarUmaVez(secao: Element, voltas: number, mostrar: (volta: number) => void) {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
  let relogio: ReturnType<typeof setInterval> | undefined;
  let volta = 0;

  function conferir() {
    if (!reduzido.matches) relogio ??= setInterval(avancar, PASSO);
    else if (relogio !== undefined) {
      parar();
      mostrar(voltas);
    }
  }

  function parar() {
    clearInterval(relogio);
    reduzido.removeEventListener('change', conferir);
  }

  function avancar() {
    if (document.hidden || secao.getBoundingClientRect().bottom <= 0) return;
    volta += 1;
    if (volta === voltas) parar();
    mostrar(volta);
  }

  reduzido.addEventListener('change', conferir);
  conferir();
  return parar;
}
