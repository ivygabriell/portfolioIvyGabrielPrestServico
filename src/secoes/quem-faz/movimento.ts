import { animarBots } from '../../movimento/bots';

/** Quanto cada verbo fica à vista na passagem, em milissegundos. */
const PAUSA = 1900;
const VERBOS = 4;

/**
 * Dá vida ao bot do painel e passa uma vez pelos quatro verbos quando metade do painel aparece. A
 * passagem termina no primeiro verbo, também se for cortada no meio, e não recomeça.
 */
export function animarPainel(painel: HTMLElement, mostrar: (verbo: number) => void) {
  let passando = false;
  let comeco: number | undefined;
  let aVista = 0;

  function trocar(verbo: number) {
    if (verbo === aVista) return;
    aVista = verbo;
    mostrar(verbo);
  }

  const { bots, acordar, desligar } = animarBots(painel, {
    // O rosto da imagem.
    olha() {
      const { left, top, width, height } = painel.getBoundingClientRect();
      return { x: left + width * 0.5, y: top + height * 0.42 };
    },
    salto: () => 280,
    movimento: {
      avancar(_dt, agora) {
        if (!passando) return false;
        comeco ??= agora;
        const passados = Math.floor((agora - comeco) / PAUSA);
        passando = passados < VERBOS;
        trocar(passando ? passados : 0);
        return passando;
      },
      terminar() {
        if (!passando) return;
        passando = false;
        trocar(0);
      },
    },
  });

  const observador = new IntersectionObserver(
    (entradas) => {
      // O primeiro aviso vem mesmo com o painel fora da tela ou só com a ponta dele.
      if ((entradas.at(-1)?.intersectionRatio ?? 0) < 0.5) return;
      observador.disconnect();
      passando = true;
      acordar();
    },
    { threshold: 0.5 },
  );
  observador.observe(painel);

  return {
    pular: () => bots[0]?.pular(),
    /** A pessoa escolheu: a passagem para onde está ou, se não começou, não começa. */
    pararPassagem() {
      observador.disconnect();
      passando = false;
    },
    desligar() {
      observador.disconnect();
      desligar();
    },
  };
}
