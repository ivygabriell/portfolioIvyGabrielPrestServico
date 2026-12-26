import { avancarPulo, balancar, bater, escala, mirar, olho, piscar, seguir } from './contas';
import { criarLaco, type Parte } from './laco';

/** Um ponto da tela, como o do ponteiro. */
interface Ponto {
  x: number;
  y: number;
}

interface Opcoes {
  /** Para onde os bots olham quando o ponteiro está parado. Sem ela, para a frente. */
  olha?: () => Ponto;
  /** O impulso do pulo, em pixels por segundo: 430 sobe 54 px. */
  salto?: () => number;
  acaso?: () => number;
}

export interface BotVivo extends Parte {
  /** Pula, se estiver no chão e o movimento for permitido. Acorda o laço, sem contar como interação. */
  pular(): void;
}

function criarBot(
  elemento: HTMLElement,
  alvo: (agora: number) => Ponto | undefined,
  rodar: () => boolean,
  { salto = () => 430, acaso = Math.random }: Opcoes,
): BotVivo {
  const olhos = elemento.querySelectorAll('path');
  let olhar = mirar(0, 0);
  let espera = 1 + acaso() * 2;
  let abertura = 1;
  let pulo = { altura: 0, subida: 0 };
  let mola = { amasso: 0, forca: 0 };

  const noAr = () => pulo.altura > 0 || pulo.subida > 0;

  function pintar() {
    const { x, y } = escala(mola.amasso);
    elemento.style.setProperty('--altura', pulo.altura.toFixed(1));
    elemento.style.setProperty('--largo', x.toFixed(3));
    elemento.style.setProperty('--alto', y.toFixed(3));
    olhos.forEach((desenho, i) => {
      desenho.setAttribute('d', olho(i === 0 ? -1 : 1, olhar, abertura));
    });
  }

  return {
    avancar(dt, agora, parando) {
      const { left, top, width, height } = elemento.getBoundingClientRect();
      const { x, y } = alvo(agora) ?? { x: left + width / 2, y: top + height / 2 - pulo.altura };
      const mira = mirar(x - left - width / 2, y - top - height / 2 + pulo.altura);
      olhar = seguir(olhar, mira, dt);
      if (parando) abertura = 1;
      else ({ espera, abertura } = piscar(espera, dt, acaso));
      const { batida, ...depois } = avancarPulo(pulo, dt);
      pulo = depois;
      mola = balancar(bater(mola, batida), dt);
      return noAr() || Math.abs(mola.amasso) > 0.002 || Math.abs(mola.forca) > 0.05;
    },
    pintar,
    repousar() {
      // Ao voltar, ele não retoma a piscada do meio.
      espera = Math.max(1, espera);
      abertura = 1;
      pulo = { altura: 0, subida: 0 };
      mola = { amasso: 0, forca: 0 };
      pintar();
    },
    pular() {
      if (noAr() || !rodar()) return;
      pulo = { altura: 0, subida: salto() };
      mola = bater(mola, -3);
    },
  };
}

/**
 * Dá vida aos bots que já estão na cena, com um laço só. Chame num efeito, e desligue ao desmontar.
 */
export function animarBots(cena: HTMLElement, opcoes: Opcoes = {}) {
  const fim = new AbortController();
  const { signal } = fim;
  const ponteiro = { x: 0, y: 0, quando: -Infinity };
  // O ponteiro parado há 1,8 s deixa de interessar.
  const alvo = (agora: number) => (agora - ponteiro.quando < 1800 ? ponteiro : opcoes.olha?.());

  const bots = [...cena.querySelectorAll<HTMLElement>('.bot')].map((elemento) => {
    const bot = criarBot(elemento, alvo, () => laco.rodar(), opcoes);
    elemento.addEventListener('click', bot.pular, { signal });
    return bot;
  });
  const laco = criarLaco(cena, bots, signal);
  addEventListener(
    'pointermove',
    ({ clientX, clientY }) => {
      Object.assign(ponteiro, { x: clientX, y: clientY, quando: performance.now() });
    },
    { signal, passive: true },
  );
  return {
    bots,
    desligar() {
      fim.abort();
      laco.desligar();
    },
  };
}
