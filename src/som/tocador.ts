// O tocador (R-22): um som por vez, tirado da fita. Ele só abre o áudio num gesto de quem visita,
// porque antes disso o navegador não deixa sair som.
// https://developer.mozilla.org/docs/Web/Media/Guides/Autoplay
import { pedirSessao, temSessao } from './sessao';
import { DURACAO, inicioNaFita, TRECHOS, trechoDe, type Som, type Trecho } from './trechos';

/** O que não sair em até este tempo depois de pedido, em milissegundos, não sai mais. */
const PRAZO = 300;
/**
 * O prazo do toque com o dedo que espera o aparelho ligar o áudio, se ninguém tocar em mais nada. Um
 * celular pode levar mais de 300 ms.
 */
const PRAZO_PARA_LIGAR = 1_000;
/**
 * Quanto esperar para pausar o áudio de quem desliga o som. Cobre o som de desligar inteiro, mesmo se o
 * aparelho ainda estiver ligando o áudio, com folga para o atraso de um fone sem fio.
 */
const ESPERA_PARA_PAUSAR = 2_000;
const VOLUME = 0.42;
/** Quanto o som anterior leva para sumir, em segundos: cortado de uma vez, ele estala. */
const SUMICO = 0.025;

export interface Entrada {
  /** Sem suporte a áudio, não devolve nada, e a página fica muda. */
  criarContexto: () => AudioContext | undefined;
  gravar: (trechos: Trecho[]) => Promise<AudioBuffer>;
}

/** Como o gesto começa: o dedo que encosta, ou o mouse ou a tecla que a pessoa aperta. */
type Comeco = 'encosta' | 'aperta';

export function criarTocador({ criarContexto, gravar }: Entrada) {
  let ligado = true;
  let contexto: AudioContext | undefined;
  let saida: GainNode | undefined;
  let fita: AudioBuffer | undefined;
  let gravacao: Promise<void> | undefined;
  let voz: { fonte: AudioBufferSourceNode; volume: GainNode } | undefined;
  /** O clique que ainda espera o áudio. Um clique novo, ou a aba escondida, toma o lugar dele. */
  let espera: symbol | undefined;
  /** Conta os gestos da página: o som que espera o áudio ligar não sai depois de outro. */
  let gestos = 0;
  /** O gesto em curso é com o dedo. */
  let comDedo = false;
  /** O relógio do áudio na última vez em que ele andou, e desde quando está ali. */
  let relogio: { hora: number; desde: number } | undefined;
  /**
   * Quanto esperar o relógio andar antes de dar o áudio como preso. Dobra a cada troca: se o aparelho
   * só é lento para ligar, trocar de novo recomeçaria a espera.
   */
  let paciencia = PRAZO_PARA_LIGAR;
  let pausa: ReturnType<typeof setTimeout> | undefined;
  /** A pausa pedida que ainda não aconteceu. Até lá, o estado do áudio diz que ele toca. */
  let pausando: Promise<void> | undefined;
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

  /**
   * O relógio do áudio só para com ele. No iPhone, o áudio interrompido pode não voltar, e o estado
   * pode dizer que ele toca: https://bugs.webkit.org/show_bug.cgi?id=276687
   * Devolve há quanto tempo ele está parado, em milissegundos.
   */
  function olharRelogio({ currentTime }: AudioContext) {
    const agora = performance.now();
    if (relogio?.hora === currentTime) return agora - relogio.desde;
    if (relogio) paciencia = PRAZO_PARA_LIGAR;
    relogio = { hora: currentTime, desde: agora };
    return 0;
  }

  /**
   * Fecha o áudio preso. Chame antes de abrir outro: o iPhone pode dar aos dois a mesma saída, ainda
   * parada. https://bugs.webkit.org/show_bug.cgi?id=276687
   */
  function descartar(preso: AudioContext) {
    preso.close().catch(() => {});
    contexto = undefined;
    saida = undefined;
    voz = undefined;
    relogio = undefined;
    pausando = undefined;
    paciencia *= 2;
  }

  const estaTocando = ({ state }: AudioContext) => state === 'running' && !pausando;

  /** Abre o áudio e a fita já no gesto, para o clique dele não esperar. O áudio preso é trocado. */
  function acordar(comeco?: Comeco) {
    gestos += 1;
    if (comeco) comDedo = comeco === 'encosta';
    // Encostar o dedo ainda não libera o áudio. Soltar libera.
    if (comeco === 'encosta' || !ligado || document.hidden) return;
    preparar();
    if (contexto && olharRelogio(contexto) > paciencia) descartar(contexto);
    // Antes de abrir: o áudio já nasce no volume de mídia. Só num gesto, porque a música para.
    pedirSessao('playback');
    const aberto = abrir();
    if (aberto && aberto.state !== 'running') void retomar(aberto);
  }

  /**
   * Para o áudio e o devolve ao aparelho. O tipo vem antes: com um escolhido, o WebKit segura a sessão
   * mesmo com o áudio pausado, e a música não volta.
   * https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/audio/MediaSessionManagerInterface.cpp
   */
  function pausar() {
    relogio = undefined;
    pedirSessao('auto');
    // Quem sai da página também esconde a aba, e o Firefox recusa o que ficou pela metade.
    const esta = contexto
      ?.suspend()
      .catch(() => {})
      .then(() => {
        if (pausando === esta) pausando = undefined;
      });
    pausando = esta;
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
    const hora = aberto.currentTime;
    fonte.start(hora, inicio, DURACAO);
    voz = desta;
    setTimeout(() => {
      if (aberto.currentTime !== hora) return;
      // O relógio não andou: este som sairia só quando ele voltasse, e o gesto seguinte troca o áudio.
      volume.disconnect();
      if (voz === desta) voz = undefined;
      if (aberto === contexto) relogio = { hora, desde: -Infinity };
    }, PRAZO);
  }

  function tocar(som: Som, posicao = 0) {
    if (!ligado || document.hidden) return;
    acordar();
    const aberto = contexto;
    if (!aberto) return;
    // Só agora: abrir o áudio pela primeira vez trava a página, no Chromium, por até 0,4 s. A
    // resposta à vista atrasa junto, e o som sai com ela.
    const quando = performance.now();
    const esperaMais = comDedo && !estaTocando(aberto);
    const esteGesto = gestos;
    const noPrazo = () => {
      const demora = performance.now() - quando;
      return demora <= PRAZO || (esperaMais && esteGesto === gestos && demora <= PRAZO_PARA_LIGAR);
    };
    const trecho = trechoDe(som, posicao);
    const este = Symbol(som);
    espera = este;
    if (fita && estaTocando(aberto)) {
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
      clearTimeout(pausa);
      if (ligado) tocar('desliga');
      ligado = !ligado;
      if (ligado) tocar('liga');
      else if (temSessao()) pausa = setTimeout(pausar, ESPERA_PARA_PAUSAR);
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
        if (!ligado) return;
        olharRelogio(contexto);
        // Sem olhar o estado: a pausa pode ainda não ter acontecido, e ele diria que o áudio toca.
        void retomar(contexto);
        return;
      }
      espera = undefined;
      voz?.volume.disconnect();
      voz = undefined;
      pausar();
    },
  };
}

export type Tocador = ReturnType<typeof criarTocador>;
