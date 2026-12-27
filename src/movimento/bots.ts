import { avancarPulo, balancar, bater, escala, mirar, olho, piscar, seguir } from './contas';
import { criarLaco, type Parte } from './laco';

/** Um ponto da tela, como o do ponteiro. */
interface Ponto {
  x: number;
  y: number;
}

/**
 * O movimento próprio de uma seção, no laço dos bots dela. O lugar parado (--x e --y) é da seção:
 * ela o põe ao montar e ao mudar a largura.
 */
export interface Movimento {
  /**
   * Um passo por quadro, antes de os bots lerem a tela: leia o que precisar e só depois escreva.
   * Diz se ainda se move, e o laço não para enquanto disser que sim. Sem nada a mover, devolva
   * false; se o lugar depende de uma transição do CSS, reponha-o também aí, porque o terminar pode
   * ter medido a tela no meio dela.
   *
   * O dt vem em segundos, até 0,033. O agora vem em milissegundos, e no primeiro quadro pode ser um
   * pouco menor que a hora em que você chamou o acordar.
   */
  avancar(dt: number, agora: number): boolean;
  /**
   * Vá direto ao estado final: a cena saiu da tela, a aba se escondeu, o movimento foi reduzido ou
   * a seção desligou. Só é chamado com um movimento em curso: começado com o acordar, ou que
   * devolveu true. Quem só segue a rolagem e devolve false nunca o recebe, e cuida do movimento
   * reduzido por conta própria, no CSS ou com matchMedia, também quando a preferência muda.
   */
  terminar(): void;
}

interface Opcoes {
  /** Para onde os bots olham quando o ponteiro está parado. Sem ela, para a frente. */
  olha?: () => Ponto;
  /** O impulso do pulo no toque. Sem ela, o normal. */
  salto?: () => number;
  movimento?: Movimento;
  acaso?: () => number;
}

interface BotVivo extends Parte {
  /**
   * Pula, se estiver no chão e o movimento for permitido. Acorda o laço, sem contar como interação.
   * O impulso é em pixels por segundo: 430 sobe 54 px.
   */
  pular(subida?: number): void;
  /**
   * Achata, com força positiva, ou estica, com negativa, sem sair do chão. Acorda o laço como o
   * pular. A força vai até 6: o pulo usa -3 ao sair.
   */
  amassar(forca: number): void;
}

function criarBot(
  elemento: HTMLElement,
  alvo: (agora: number) => Ponto | undefined,
  rodar: () => boolean,
  acaso: () => number,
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
    repousar(deRepente) {
      if (deRepente) olhar = mirar(0, 0);
      abertura = 1;
      pulo = { altura: 0, subida: 0 };
      mola = { amasso: 0, forca: 0 };
      pintar();
    },
    pular(subida = 430) {
      if (noAr() || !rodar()) return;
      pulo = { altura: 0, subida };
      mola = bater(mola, -3);
    },
    amassar(forca) {
      if (rodar()) mola = bater(mola, forca);
    },
  };
}

/** Põe o movimento da seção no laço e lembra se ele está em curso, para só então o terminar. */
function criarParteDaSecao(movimento: Movimento) {
  let emCurso = false;
  return {
    comecar() {
      emCurso = true;
    },
    avancar(dt: number, agora: number) {
      const antes = emCurso;
      const segue = movimento.avancar(dt, agora);
      // Se a seção desligou neste passo, o movimento já terminou, e não volta a estar em curso.
      emCurso = segue && (emCurso || !antes);
      return emCurso;
    },
    pintar() {},
    repousar() {
      if (!emCurso) return;
      emCurso = false;
      movimento.terminar();
    },
  };
}

const SEM_MOVIMENTO: Movimento = { avancar: () => false, terminar: () => {} };

/**
 * Dá vida aos bots que já estão na cena, com um laço só. Chame num efeito, e desligue ao desmontar.
 */
export function animarBots(
  cena: HTMLElement,
  { olha, salto, movimento = SEM_MOVIMENTO, acaso = Math.random }: Opcoes = {},
) {
  const fim = new AbortController();
  const { signal } = fim;
  const ponteiro = { x: 0, y: 0, quando: -Infinity };
  // O ponteiro parado há 1,8 s deixa de interessar.
  const alvo = (agora: number) => (agora - ponteiro.quando < 1800 ? ponteiro : olha?.());

  const bots = [...cena.querySelectorAll<HTMLElement>('.bot')].map((elemento) => {
    const bot = criarBot(elemento, alvo, () => laco.rodar(), acaso);
    elemento.addEventListener('click', () => bot.pular(salto?.()), { signal });
    return bot;
  });
  const daSecao = criarParteDaSecao(movimento);
  // A seção vem antes: o pulo ou o amassado que ela pede no último passo já conta neste quadro.
  const laco = criarLaco(cena, [daSecao, ...bots], signal);
  addEventListener(
    'pointermove',
    ({ clientX, clientY }) => {
      Object.assign(ponteiro, { x: clientX, y: clientY, quando: performance.now() });
    },
    { signal, passive: true },
  );
  return {
    bots: bots.map(({ pular, amassar }) => ({ pular, amassar })),
    /**
     * Começa o movimento da seção, sem contar como interação. Ou ele acontece, ou, se nada pode se
     * mover agora, o terminar é chamado aqui dentro, na hora. Por isso, chame depois de a tela
     * mudar, num efeito que depende da escolha: no clique, o React ainda não abriu o item, e o
     * terminar mediria o lugar antigo. O movimento começado assim não precisa conferir a tela, a
     * aba nem o movimento reduzido.
     */
    acordar() {
      if (signal.aborted) return;
      daSecao.comecar();
      laco.acordar();
    },
    desligar() {
      fim.abort();
      laco.desligar();
    },
  };
}
