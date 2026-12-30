// A cena em que o bot procura o lugar vago e se encaixa (R-20, R-21, R-14).
//
// O CSS sem data-cena é o desenho final. O script só marca:
//   espera    · fora da tela: o lugar está vago, e o bot ainda não veio;
//   procura   · o bot anda, no lugar de --ia-x e --ia-y;
//   encaixou  · ele chegou agora, e os blocos respondem.
import { animarBots } from '../../movimento/bots';
import { quandoCalma } from '../../movimento/calma';
import { DURACAO, noPercurso, type Lugar, type Passo } from './percurso';
import { quandoParar } from '../../movimento/quando-parar';

/** Quanto da cena precisa estar à vista para ela começar, como no protótipo. */
const A_VISTA = 0.45;

/** Os três blocos de cima, em que o bot espia, e o lugar vago. */
export interface Paradas {
  blocos: [HTMLElement, HTMLElement, HTMLElement];
  vago: HTMLElement;
}

/** O meio da borda de cima de um bloco, a partir de onde o bot pisa no lugar vago. */
function emCima(bloco: HTMLElement, vago: HTMLElement): Lugar {
  return {
    x: bloco.offsetLeft + bloco.offsetWidth / 2 - vago.offsetLeft - vago.offsetWidth / 2,
    y: bloco.offsetTop - vago.offsetTop - vago.offsetHeight,
  };
}

/** Liga a cena. A volta desliga e deixa o desenho final. */
export function ligarCena(cena: HTMLElement, { blocos, vago }: Paradas): () => void {
  const [primeiro, segundo, terceiro] = blocos;
  const corpo = cena.querySelector<HTMLElement>('.bot') ?? cena;
  let inicio: number | undefined;
  // Parado no lugar vago, como no desenho final.
  let passo: Pick<Passo, 'parada' | 'noAr'> = { parada: 3, noAr: false };
  let pararDeEsperar = () => {};

  /** Ele olha para o próximo lugar. Já encaixado, para a frente. */
  function olha() {
    const { left, top, width, height } = (
      [segundo, terceiro][passo.parada] ?? vago
    ).getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  }

  /** Põe o bot onde ele está neste momento da cena. */
  function posicionar(ms: number) {
    // Mede sempre: a largura da tela pode mudar no meio.
    const lugares: [Lugar, Lugar, Lugar, Lugar] = [
      emCima(primeiro, vago),
      emCima(segundo, vago),
      emCima(terceiro, vago),
      { x: 0, y: 0 },
    ];
    const { x, y, ...novo } = noPercurso(ms, lugares, innerHeight * 0.3);
    corpo.style.setProperty('--ia-x', `${x.toFixed(1)}px`);
    corpo.style.setProperty('--ia-y', `${y.toFixed(1)}px`);
    return novo;
  }

  function avancar(_dt: number, agora: number) {
    if (cena.dataset.cena !== 'procura') return false;
    inicio ??= agora;
    const ms = agora - inicio;
    const novo = posicionar(ms);
    // Estica ao sair e achata ao cair.
    if (novo.noAr !== passo.noAr) bot?.amassar(novo.noAr ? -3 : 5);
    passo = novo;
    if (ms < DURACAO) return true;
    cena.dataset.cena = 'encaixou';
    return false;
  }

  const ficarPronta = () => {
    passo = { parada: 3, noAr: false };
    delete cena.dataset.cena;
  };
  const vida = animarBots(cena, { olha, movimento: { avancar, terminar: ficarPronta } });
  const [bot] = vida.bots;

  function comecar() {
    pararDeEsperar();
    // Antes da marca: o primeiro quadro só vem depois, e até lá o bot apareceria no lugar vago.
    passo = posicionar(0);
    cena.dataset.cena = 'procura';
    vida.acordar();
  }

  const observador = new IntersectionObserver((entradas) => {
    observador.disconnect();
    // O que já está à vista quando o script chega fica pronto: esconder ali faria a cena piscar.
    if (entradas.at(-1)?.isIntersecting) return;
    cena.dataset.cena = 'espera';
    const desligarACalma = quandoCalma(cena, comecar, A_VISTA);
    // O lugar não pode ficar vazio à vista de quem parou antes disso.
    const desligarAParada = quandoParar(vago, comecar);
    pararDeEsperar = () => {
      desligarACalma();
      desligarAParada();
    };
  });
  observador.observe(cena);

  return () => {
    observador.disconnect();
    pararDeEsperar();
    vida.desligar();
    ficarPronta();
  };
}
