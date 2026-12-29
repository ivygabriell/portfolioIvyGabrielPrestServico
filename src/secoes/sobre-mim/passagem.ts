import { animarBots } from '../../movimento/bots';
import { quandoCalma } from '../../movimento/calma';

/** Quanto cada etapa fica à vista na passagem, em milissegundos. */
const PAUSA = 1900;

interface Passagem {
  /** O painel e as etapas: a passagem segue enquanto uma parte dela está na tela. */
  quadro: HTMLElement;
  /** Onde estão a foto e o bot: a passagem começa com metade dele à vista. */
  painel: HTMLElement;
  quantas: number;
  mostrar: (etapa: number) => void;
}

/**
 * Dá vida ao bot do painel e passa uma vez por todas as etapas quando metade do painel aparece, com a
 * rolagem calma. A passagem termina na primeira, também se for cortada no meio, e não recomeça.
 */
export function animarEtapas({ quadro, painel, quantas, mostrar }: Passagem) {
  let passando = false;
  let comeco: number | undefined;
  let aVista = 0;

  function trocar(etapa: number) {
    if (etapa === aVista) return;
    aVista = etapa;
    mostrar(etapa);
  }

  const { bots, acordar, desligar } = animarBots(quadro, {
    // O rosto da foto.
    olha() {
      const { left, top, width, height } = painel.getBoundingClientRect();
      return { x: left + width * 0.5, y: top + height * 0.42 };
    },
    salto: () => 280,
    movimento: {
      avancar(_dt, agora) {
        if (!passando) return false;
        comeco ??= agora;
        const passadas = Math.floor((agora - comeco) / PAUSA);
        passando = passadas < quantas;
        trocar(passando ? passadas : 0);
        return passando;
      },
      terminar() {
        if (!passando) return;
        passando = false;
        trocar(0);
      },
    },
  });

  const desistir = quandoCalma(painel, () => {
    passando = true;
    acordar();
  });

  /** A pessoa escolheu ou tocou: a passagem para onde está ou, se não começou, não começa. */
  function pararPassagem() {
    desistir();
    passando = false;
  }
  // O clique, e não o toque: quem só rola a página com o dedo não quis parar nada.
  quadro.addEventListener('click', pararPassagem);

  return {
    pular: () => bots[0]?.pular(),
    pararPassagem,
    desligar() {
      quadro.removeEventListener('click', pararPassagem);
      desistir();
      desligar();
    },
  };
}
