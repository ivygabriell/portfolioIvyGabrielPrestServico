// A cena em que o serviço nasce da planta (R-10, R-21, R-14).
//
// O CSS sem data-cena é o desenho final. O script só marca:
//   espera    · fora da tela: a planta ainda não foi desenhada;
//   constroi  · as linhas se desenham, e cada parte entra no lugar. Os tempos estão no CSS.
import { animarBots } from '../../movimento/bots';
import { quandoCalma } from '../../movimento/calma';
import { ateOFim } from '../../movimento/entrada';

interface Partes {
  /** O cartão que se constrói. */
  cartao: HTMLElement;
  desenho: HTMLElement;
  /** O botão "Ver de novo". */
  repetir: HTMLElement;
}

/** O pulo do bot quando o último motivo ganha cor: mais baixo que o do toque. */
const PULO = 190;

/** Quanto do cartão precisa estar à vista para a cena começar. */
const A_VISTA = 0.45;
/** Quanto a rolagem fica parada antes de a cena começar com menos que isso à vista. */
const PARADA = 1000;

/** Chama quando a rolagem para com um pedaço do desenho à vista. A volta desliga. */
function quandoParar(desenho: HTMLElement, comecar: () => void): () => void {
  const fim = new AbortController();
  const { signal } = fim;
  let naTela = false;
  let espera: ReturnType<typeof setTimeout> | undefined;
  const contar = () => {
    clearTimeout(espera);
    // No Firefox e no WebKit, um aviso do observador ainda pode chegar depois do disconnect.
    if (signal.aborted) return;
    if (naTela && !document.hidden) espera = setTimeout(comecar, PARADA);
  };
  const observador = new IntersectionObserver((entradas) => {
    naTela = entradas.at(-1)?.isIntersecting ?? naTela;
    contar();
  });
  observador.observe(desenho);
  addEventListener('scroll', contar, { signal, passive: true });
  document.addEventListener('visibilitychange', contar, { signal });
  return () => {
    fim.abort();
    observador.disconnect();
    clearTimeout(espera);
  };
}

/** Liga a cena. A volta desliga e deixa o desenho final. */
export function ligarCena(medida: HTMLElement, { cartao, desenho, repetir }: Partes): () => void {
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
    const desligarACalma = quandoCalma(cartao, construir, A_VISTA);
    // O desenho não pode ficar vazio à vista de quem parou antes disso.
    const desligarAParada = quandoParar(desenho, construir);
    pararDeEsperar = () => {
      desligarACalma();
      desligarAParada();
    };
  });
  observador.observe(medida);

  const tocarDeNovo = () => {
    // No celular, o desenho pode ter saído da tela. Inteiro à vista, ele não faz a página rolar.
    desenho.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    construir();
  };
  repetir.addEventListener('click', tocarDeNovo, { signal });
  // Antes disto, o botão não faria nada, e o CSS só guarda o lugar dele.
  repetir.dataset.liga = '';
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
    delete repetir.dataset.liga;
    vida.desligar();
    ficarPronta();
  };
}
