// A cena em que o serviço nasce da planta (R-10, R-21, R-14).
//
// O CSS sem data-cena é o desenho final. O script só marca:
//   espera    · fora da tela: a planta ainda não foi desenhada;
//   constroi  · as linhas se desenham, e cada parte entra no lugar. Os tempos estão no CSS.
import { animarBots } from '../../movimento/bots';
import { quandoCalma } from '../../movimento/calma';
import { ateOFim } from '../../movimento/entrada';

interface Partes {
  desenho: HTMLElement;
  /** O botão "Ver de novo". */
  repetir: HTMLElement;
}

/** O pulo do bot quando o último motivo ganha cor: mais baixo que o do toque. */
const PULO = 190;

/** Liga a cena. A volta desliga e deixa o desenho final. */
export function ligarCena(medida: HTMLElement, { desenho, repetir }: Partes): () => void {
  const fim = new AbortController();
  const { signal } = fim;
  const vida = animarBots(medida);
  let pararDeEsperar = () => {};
  let terminar = () => {};

  const limpar = () => {
    delete medida.dataset.cena;
  };
  const ficarPronta = () => {
    observador.disconnect();
    pararDeEsperar();
    terminar();
    limpar();
  };
  const construir = () => {
    ficarPronta();
    // Ler as animações aplica o estilo sem a marca. Sem isso, a cena em curso não recomeçaria.
    medida.getAnimations();
    medida.dataset.cena = 'constroi';
    // No próprio elemento só há uma, que dura a cena inteira.
    terminar = ateOFim(medida.getAnimations(), limpar);
  };

  const observador = new IntersectionObserver((entradas) => {
    observador.disconnect();
    // O que já está à vista quando o script chega fica pronto: esconder ali faria a cena piscar.
    if (entradas.at(-1)?.isIntersecting) return;
    medida.dataset.cena = 'espera';
    // Ao primeiro sinal do desenho: ele nunca fica vazio à vista com a rolagem parada.
    pararDeEsperar = quandoCalma(desenho, construir, 0);
  });
  observador.observe(medida);

  repetir.addEventListener('click', construir, { signal });
  // Quem chega pelo teclado vê o desenho pronto, sem esperar a cena.
  const focar = ({ target }: FocusEvent) => {
    const peloTeclado = target instanceof Element && target.matches(':focus-visible');
    if (peloTeclado && medida.dataset.cena === 'espera') ficarPronta();
  };
  medida.addEventListener('focusin', focar, { signal });
  const pular = ({ target }: AnimationEvent) => {
    if (target instanceof Element && target.matches('.medida-motivos li:last-child svg'))
      vida.bots[0]?.pular(PULO);
  };
  medida.addEventListener('animationend', pular, { signal });

  return () => {
    fim.abort();
    vida.desligar();
    ficarPronta();
  };
}
