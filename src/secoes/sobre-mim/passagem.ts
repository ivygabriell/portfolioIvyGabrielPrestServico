import { animarBots } from '../../movimento/bots';
import { quandoCalma } from '../../movimento/calma';

/** Quanto cada etapa fica à vista na passagem, em milissegundos. */
const PAUSA = 1900;
const ETAPAS = 4;

/**
 * Dá vida ao bot do painel e passa uma vez pelas quatro etapas quando metade do painel aparece, com
 * a rolagem calma. A passagem termina na primeira, também se for cortada no meio, e não recomeça.
 */
export function animarPainel(painel: HTMLElement, mostrar: (etapa: number) => void) {
  let passando = false;
  let comeco: number | undefined;
  let aVista = 0;

  function trocar(etapa: number) {
    if (etapa === aVista) return;
    aVista = etapa;
    mostrar(etapa);
  }

  const { bots, acordar, desligar } = animarBots(painel, {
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
        passando = passadas < ETAPAS;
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

  return {
    pular: () => bots[0]?.pular(),
    /** A pessoa escolheu: a passagem para onde está ou, se não começou, não começa. */
    pararPassagem() {
      desistir();
      passando = false;
    },
    desligar() {
      desistir();
      desligar();
    },
  };
}
