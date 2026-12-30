// Apoio dos testes: a pessoa interage, e o arquivo do movimento chega. Chame dentro do act, depois de
// montar, com o matchMedia e o IntersectionObserver já trocados.
import { pedirMovimento } from './depois';

export async function interagir() {
  dispatchEvent(new Event('scroll'));
  if (!(await pedirMovimento())) throw new Error('o arquivo do movimento não chegou');
}
