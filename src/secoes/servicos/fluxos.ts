// Quando os quatro fluxos da automação andam (R-08). O movimento em si é da tela, no estilo dela, e o
// botão que os pausa é do componente. Chega depois da abertura.
import { quandoCalma } from '../../movimento/calma';
import { quandoParar } from './quando-parar';

interface Avisos {
  /** Uma vez, com metade da cena à vista ou com a rolagem parada num pedaço dela. */
  comecar: () => void;
  /** A cena entrou na tela ou saiu dela. A aba escondida conta como fora. */
  mudarVista: (aVista: boolean) => void;
}

/**
 * Acompanha a cena. A que já está à vista quando o arquivo chega também começa: os passos completos
 * só passam a andar, como em quem chega rolando, e nada se esconde nem muda de lugar.
 */
export function ligarFluxos(
  cena: Element,
  pausa: HTMLElement,
  { comecar, mudarVista }: Avisos,
): () => void {
  let naTela = false;
  const conferir = () => mudarVista(naTela && !document.hidden);
  const observador = new IntersectionObserver((avisos) => {
    naTela = avisos.at(-1)?.isIntersecting ?? naTela;
    conferir();
  });
  observador.observe(cena);
  document.addEventListener('visibilitychange', conferir);
  const desligarCalma = quandoCalma(cena, comecar);
  const desligarParada = quandoParar(cena, comecar);
  // Antes daqui não há o que pausar, e o botão só guarda o lugar.
  pausa.dataset.liga = '';
  return () => {
    delete pausa.dataset.liga;
    observador.disconnect();
    document.removeEventListener('visibilitychange', conferir);
    desligarCalma();
    desligarParada();
  };
}
