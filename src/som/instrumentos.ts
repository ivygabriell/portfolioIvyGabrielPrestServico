// Os instrumentos e a partitura (R-22), do protótipo aprovado. Mudar um número aqui muda um som que
// a pessoa já ouviu e aprovou.
import type { Som } from './trechos';

/** Dó pentatônico, em hertz: quaisquer duas notas combinam. */
const ESCALA = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25] as const;
type Grau = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** O que iguala o volume dos sons, medido como numa caixa pequena. */
const REFORCO: Partial<Record<Som, number>> = {
  passo: 2,
  escuro: 1.6,
  claro: 1.5,
  fecha: 1.3,
  desliga: 1.25,
  duvida: 1.25,
};

interface Toque {
  /** A frequência no começo e no fim, em hertz. */
  de: number;
  ate: number;
  volume: number;
  /** Quanto leva para sumir, em segundos. */
  queda: number;
  /** Quanto leva para chegar ao volume, em segundos. */
  ataque?: number;
}

function encherDeRuido(amostras: Float32Array, volume: (parte: number) => number = () => 1) {
  for (let i = 0; i < amostras.length; i += 1)
    amostras[i] = (Math.random() * 2 - 1) * volume(i / amostras.length);
}

/** Uma sala pequena: tira o som seco de alarme. */
function criarSala(contexto: BaseAudioContext, saida: AudioNode) {
  const { sampleRate } = contexto;
  const eco = contexto.createConvolver();
  const resposta = contexto.createBuffer(2, Math.floor(sampleRate * 0.32), sampleRate);
  for (const lado of [0, 1])
    encherDeRuido(resposta.getChannelData(lado), (parte) => (1 - parte) ** 3.2);
  eco.buffer = resposta;
  const volume = contexto.createGain();
  volume.gain.value = 0.1;
  eco.connect(volume).connect(saida);
  return eco;
}

/** Monta os instrumentos e devolve quem toca cada som na hora marcada, em segundos. */
export function criarInstrumentos(contexto: BaseAudioContext, saida: AudioNode) {
  const ruido = contexto.createBuffer(1, contexto.sampleRate, contexto.sampleRate);
  encherDeRuido(ruido.getChannelData(0));
  const sala = criarSala(contexto, saida);
  let reforco = 1;

  /** O volume que sobe no ataque e some na queda, ligado à saída e à sala. */
  function envelope(quando: number, { volume, queda, ataque = 0.004 }: Toque) {
    const no = contexto.createGain();
    no.gain.setValueAtTime(0, quando);
    no.gain.linearRampToValueAtTime(volume * reforco, quando + ataque);
    no.gain.exponentialRampToValueAtTime(0.0001, quando + ataque + queda);
    no.gain.linearRampToValueAtTime(0, quando + ataque + queda + 0.01);
    no.connect(saida);
    no.connect(sala);
    return { no, fim: quando + ataque + queda + 0.03 };
  }

  function onda(quando: number, toque: Toque) {
    const oscilador = contexto.createOscillator();
    const { no, fim } = envelope(quando, toque);
    oscilador.frequency.setValueAtTime(toque.de, quando);
    oscilador.frequency.exponentialRampToValueAtTime(toque.ate, quando + toque.queda * 0.7);
    oscilador.connect(no);
    oscilador.start(quando);
    oscilador.stop(fim);
  }

  function sopro(quando: number, foco: number, toque: Toque) {
    const { ataque = 0.004, queda } = toque;
    const fonte = contexto.createBufferSource();
    const filtro = contexto.createBiquadFilter();
    const { no, fim } = envelope(quando, toque);
    fonte.buffer = ruido;
    fonte.loop = true;
    filtro.type = 'bandpass';
    filtro.Q.value = foco;
    filtro.frequency.setValueAtTime(toque.de, quando);
    filtro.frequency.exponentialRampToValueAtTime(toque.ate, quando + ataque + queda);
    fonte.connect(filtro).connect(no);
    fonte.start(quando, Math.random() * 0.8);
    fonte.stop(fim);
  }

  /** Uma nota de madeira: o corpo, um harmônico que some logo e o toque da baqueta. */
  function nota(quando: number, grau: Grau, volume: number, queda: number) {
    const tom = ESCALA[grau];
    const harmonico = tom * 3.93;
    onda(quando, { de: tom, ate: tom, volume, queda });
    onda(quando, {
      de: harmonico,
      ate: harmonico,
      volume: volume * 0.2,
      queda: queda * 0.22,
      ataque: 0.002,
    });
    sopro(quando, 1.2, { de: 2400, ate: 1500, volume: volume * 0.22, queda: 0.018, ataque: 0.001 });
  }

  function toqueCurto(quando: number, volume: number, tom: number) {
    onda(quando, { de: tom * 1.5, ate: tom, volume, queda: 0.075, ataque: 0.002 });
    sopro(quando, 1, { de: 1300, ate: 700, volume: volume * 0.35, queda: 0.02, ataque: 0.001 });
  }

  /** Um interruptor, sem nota: a tecla vira e, logo depois, encosta. */
  function interruptor(quando: number, tom: number) {
    const encosta = quando + 0.042;
    const ataque = 0.001;
    sopro(quando, 1.3, { de: 3400, ate: 1900, volume: 0.34, queda: 0.016, ataque });
    onda(quando, { de: tom * 1.4, ate: tom, volume: 0.15, queda: 0.035, ataque });
    sopro(encosta, 1.2, { de: 2200, ate: 1200, volume: 0.2, queda: 0.018, ataque });
    onda(encosta, { de: tom * 0.8, ate: tom * 0.55, volume: 0.13, queda: 0.05, ataque });
  }

  /** A nota de cada posição. O mapa da fita só pede as que existem. */
  const grau = (graus: readonly Grau[], posicao: number): Grau => graus[posicao] ?? 0;

  const partitura: Record<Som, (quando: number, posicao: number) => void> = {
    passo: (t) => toqueCurto(t, 0.13, 340),
    comeca(t) {
      onda(t, { de: 300, ate: 620, volume: 0.12, queda: 0.08 });
      nota(t + 0.05, 3, 0.15, 0.2);
      nota(t + 0.12, 5, 0.17, 0.28);
    },
    abre(t) {
      nota(t, 2, 0.12, 0.2);
      nota(t + 0.06, 5, 0.12, 0.2);
    },
    fecha(t) {
      nota(t, 3, 0.11, 0.16);
      nota(t + 0.055, 0, 0.11, 0.16);
    },
    escuro: (t) => interruptor(t, 330),
    claro: (t) => interruptor(t, 460),
    servico: (t, i) => nota(t, grau([0, 2, 3, 4, 5], i), 0.18, 0.26),
    frase: (t, i) => nota(t, grau([0, 1, 2, 3, 4], i), 0.17, 0.24),
    duvida(t, i) {
      onda(t, { de: 190, ate: 330, volume: 0.1, queda: 0.07 });
      nota(t + 0.04, grau([0, 1, 2, 3, 4], i), 0.13, 0.22);
    },
    etapa: (t, i) => nota(t, grau([0, 2, 3, 5], i), 0.17, 0.26),
    aba(t, i) {
      toqueCurto(t, 0.1, 210);
      nota(t + 0.03, grau([5, 4, 3, 2, 0], i), 0.12, 0.2);
    },
    trabalho(t) {
      onda(t, { de: 360, ate: 760, volume: 0.12, queda: 0.08 });
      nota(t + 0.06, 7, 0.12, 0.24);
    },
    bot: (t) => onda(t, { de: 300, ate: 620, volume: 0.17, queda: 0.13 }),
    liga(t) {
      nota(t, 3, 0.15, 0.2);
      nota(t + 0.08, 5, 0.17, 0.28);
    },
    desliga(t) {
      nota(t, 5, 0.12, 0.15);
      nota(t + 0.07, 3, 0.12, 0.18);
    },
  };

  return (som: Som, quando: number, posicao: number) => {
    reforco = REFORCO[som] ?? 1;
    partitura[som](quando, posicao);
  };
}
