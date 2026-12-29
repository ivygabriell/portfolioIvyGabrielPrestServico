// O tocador (R-22): um som por vez, tirado da fita. Ele só abre o áudio num gesto de quem visita,
// porque antes disso o navegador não deixa sair som.
// https://developer.mozilla.org/docs/Web/Media/Guides/Autoplay
import { DURACAO, inicioNaFita, TRECHOS, trechoDe, type Som, type Trecho } from './trechos';

/** O que não sair em até este tempo depois de pedido, em milissegundos, não sai mais. */
const PRAZO = 300;
const VOLUME = 0.42;
/** Quanto o som anterior leva para sumir, em segundos: cortado de uma vez, ele estala. */
const SUMICO = 0.025;

export interface Entrada {
  /** Sem suporte a áudio, não devolve nada, e a página fica muda. */
  criarContexto: () => AudioContext | undefined;
  gravar: (trechos: Trecho[]) => Promise<AudioBuffer>;
}

export function criarTocador({ criarContexto, gravar }: Entrada) {
  let ligado = true;
  let contexto: AudioContext | undefined;
  let saida: GainNode | undefined;
  let fita: AudioBuffer | undefined;
  let gravacao: Promise<void> | undefined;
  let voz: { fonte: AudioBufferSourceNode; volume: GainNode } | undefined;
  /** O clique que ainda espera o áudio. Um clique novo, ou a aba escondida, toma o lugar dele. */
  let espera: symbol | undefined;
  const interessados = new Set<() => void>();

  /** Grava a fita, se ainda não gravou. Se falhar, a página segue muda: o som é só um extra. */
  function preparar() {
    gravacao ??= gravar(TRECHOS).then(
      (pronta) => {
        fita = pronta;
      },
      () => {},
    );
  }

  function abrir() {
    contexto ??= criarContexto();
    if (!contexto || saida) return contexto;
    saida = contexto.createGain();
    saida.gain.value = VOLUME;
    saida.connect(contexto.destination);
    return contexto;
  }

  /** O navegador pode recusar enquanto não houver um gesto: o próximo tenta de novo. */
  const retomar = (parado: AudioContext) => parado.resume().catch(() => {});

  /** Abre o áudio e a fita já no começo do gesto, para o clique dele não esperar. */
  function acordar() {
    if (!ligado || document.hidden) return;
    preparar();
    const aberto = abrir();
    if (aberto && aberto.state !== 'running') void retomar(aberto);
  }

  function apagarAnterior(agora: number) {
    if (!voz) return;
    voz.volume.gain.setValueAtTime(1, agora);
    voz.volume.gain.linearRampToValueAtTime(0, agora + SUMICO);
    voz.fonte.stop(agora + SUMICO);
    voz = undefined;
  }

  function soltar(aberto: AudioContext, gravado: AudioBuffer, inicio: number) {
    if (!saida) return;
    apagarAnterior(aberto.currentTime);
    const fonte = aberto.createBufferSource();
    const volume = aberto.createGain();
    const desta = { fonte, volume };
    fonte.buffer = gravado;
    fonte.connect(volume).connect(saida);
    fonte.addEventListener('ended', () => {
      volume.disconnect();
      if (voz === desta) voz = undefined;
    });
    fonte.start(aberto.currentTime, inicio, DURACAO);
    voz = desta;
  }

  function tocar(som: Som, posicao = 0) {
    if (!ligado || document.hidden) return;
    acordar();
    const aberto = contexto;
    if (!aberto) return;
    // Só agora: abrir o áudio pela primeira vez trava a página, no Chromium, por até 0,4 s. A
    // resposta à vista atrasa junto, e o som sai com ela.
    const quando = performance.now();
    const noPrazo = () => performance.now() - quando <= PRAZO;
    const trecho = trechoDe(som, posicao);
    const este = Symbol(som);
    espera = este;
    if (fita && aberto.state === 'running') {
      soltar(aberto, fita, inicioNaFita(trecho));
      return;
    }
    // A fita inteira pode levar segundos para gravar. O clique que chega antes grava só o som dele.
    const inicio = fita ? inicioNaFita(trecho) : 0;
    Promise.all([fita ?? gravar([trecho]), retomar(aberto)]).then(
      ([gravado]) => {
        if (espera === este && aberto.state === 'running' && noPrazo())
          soltar(aberto, gravado, inicio);
      },
      // Não gravou: este clique fica mudo, e a página segue.
      () => {},
    );
  }

  return {
    preparar,
    acordar,
    tocar,
    ligado: () => ligado,
    /** Liga ou desliga tudo. Desligar ainda faz o som de desligar, o último. */
    alternar() {
      if (ligado) tocar('desliga');
      ligado = !ligado;
      if (ligado) tocar('liga');
      interessados.forEach((avisar) => avisar());
    },
    /** Chama o avisar quando o botão liga ou desliga, e devolve como parar. */
    acompanhar(avisar: () => void) {
      interessados.add(avisar);
      return () => {
        interessados.delete(avisar);
      };
    },
    /** Com a aba escondida o áudio para, e o som do meio não continua na volta. */
    conferirAba() {
      if (!contexto) return;
      if (!document.hidden) {
        if (ligado) void retomar(contexto);
        return;
      }
      espera = undefined;
      voz?.volume.disconnect();
      voz = undefined;
      // Quem sai da página também esconde a aba, e o Firefox recusa o que ficou pela metade.
      contexto.suspend().catch(() => {});
    },
  };
}

export type Tocador = ReturnType<typeof criarTocador>;
