// Escuta o som que sai de verdade da página: desvia a saída para um AnalyserNode com volume final
// zero, e o teste não toca nada no computador.
// https://developer.mozilla.org/docs/Web/API/AnalyserNode
import { expect, type Page } from '@playwright/test';
import { DURACAO, TRECHOS } from '../../../src/som/trechos';

/** Um trecho da fita que a página mandou sair, no relógio do áudio, em segundos. */
interface Pedido {
  trecho: number;
  inicio: number;
  fim: number;
}
interface Escuta {
  contextos: AudioContext[];
  pedidos: Pedido[];
  /** O volume de cada centésimo de segundo que saiu, do primeiro toque até agora. */
  volumes: number[];
  /** A fita inteira, quando termina de gravar. */
  fita?: AudioBuffer;
}
type ComEscuta = { escuta: Escuta };

/** Chame antes de abrir a página. */
export const escutar = (page: Page) =>
  page.addInitScript((duracaoDaFita) => {
    const escuta: Escuta = { contextos: [], pedidos: [], volumes: [] };
    Object.assign(window, { escuta });
    const ligar = AudioNode.prototype.connect as (destino: AudioNode) => AudioNode;

    function medir(contexto: AudioContext, analisador: AnalyserNode) {
      const amostras = new Float32Array(analisador.fftSize);
      const centesimo = Math.round(contexto.sampleRate / 100);
      let lidas = Math.round(contexto.currentTime * contexto.sampleRate);
      // O analisador guarda mais de meio segundo: uma leitura atrasada não perde nada.
      setInterval(() => {
        const agora = Math.round(contexto.currentTime * contexto.sampleRate);
        const novas = Math.floor((agora - lidas) / centesimo);
        if (novas === 0) return;
        analisador.getFloatTimeDomainData(amostras);
        const comeco = Math.max(0, amostras.length - novas * centesimo);
        for (let i = comeco; i < amostras.length; i += centesimo)
          escuta.volumes.push(Math.max(...amostras.subarray(i, i + centesimo).map(Math.abs)));
        lidas += novas * centesimo;
      }, 50);
    }

    AudioNode.prototype.connect = function (this: AudioNode, destino: AudioNode) {
      const { context } = this;
      if (!(destino instanceof AudioDestinationNode) || !(context instanceof AudioContext))
        return ligar.call(this, destino);
      const analisador = context.createAnalyser();
      analisador.fftSize = 32_768;
      const mudo = context.createGain();
      mudo.gain.value = 0;
      ligar.call(this, analisador);
      ligar.call(analisador, mudo);
      ligar.call(mudo, destino);
      escuta.contextos.push(context);
      medir(context, analisador);
      return destino;
    } as typeof AudioNode.prototype.connect;

    const { start, stop } = AudioBufferSourceNode.prototype;
    const emCurso = new WeakMap<AudioNode, Pedido>();
    AudioBufferSourceNode.prototype.start = function (quando = 0, trecho = 0, duracao = 0) {
      if (this.context instanceof AudioContext) {
        const inicio = Math.max(quando, this.context.currentTime);
        const pedido = { trecho, inicio, fim: inicio + duracao };
        emCurso.set(this, pedido);
        escuta.pedidos.push(pedido);
        start.call(this, quando, trecho, duracao);
      } else start.call(this, quando, trecho);
    };
    AudioBufferSourceNode.prototype.stop = function (quando = 0) {
      const pedido = emCurso.get(this);
      if (pedido) pedido.fim = Math.min(pedido.fim, quando);
      stop.call(this, quando);
    };

    const { startRendering } = OfflineAudioContext.prototype;
    OfflineAudioContext.prototype.startRendering = async function () {
      const gravado = await startRendering.call(this);
      if (gravado.duration > duracaoDaFita / 2) escuta.fita = gravado;
      return gravado;
    };
  }, TRECHOS.length * DURACAO);

/** Espera a fita inteira: antes dela, cada som vem de uma gravação curta, sem nome para o teste. */
export const esperarFita = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => !!(window as unknown as ComEscuta).escuta.fita), {
      timeout: 15_000,
    })
    .toBe(true);

/** Quantos áudios a página abriu, e como está o último. */
export const audio = (page: Page) =>
  page.evaluate(() => {
    const { contextos } = (window as unknown as ComEscuta).escuta;
    return { abertos: contextos.length, estado: contextos.at(-1)?.state };
  });

/** Os sons pedidos, na ordem, com a nota de quem tem mais de uma. */
export async function sonsPedidos(page: Page) {
  const pedidos = await page.evaluate(() => (window as unknown as ComEscuta).escuta.pedidos);
  return pedidos.map(({ trecho }) => TRECHOS[Math.round(trecho / DURACAO)]?.som);
}

/** Por quanto tempo, em segundos, cada som ainda soava quando o seguinte começou. */
export async function sobras(page: Page) {
  const pedidos = await page.evaluate(() => (window as unknown as ComEscuta).escuta.pedidos);
  return pedidos.slice(1).map(({ inicio }, i) => (pedidos[i]?.fim ?? 0) - inicio);
}

/** Quantos sons saíram: um termina depois de 60 milésimos de silêncio. */
export const sonsOuvidos = (page: Page) =>
  page.evaluate(() => {
    const { volumes } = (window as unknown as ComEscuta).escuta;
    let silencio = Infinity;
    let sons = 0;
    for (const volume of volumes) {
      if (volume < 0.003) silencio += 1;
      else {
        if (silencio > 6) sons += 1;
        silencio = 0;
      }
    }
    return sons;
  });

/**
 * Dá o primeiro toque e espera o som dele. O site não toca o que demorar mais de 0,3 s, e abrir o
 * áudio na máquina do CI às vezes demora mais: até o som sair, o relógio desse prazo fica parado. Os
 * sons seguintes não esperam o áudio abrir. O prazo é cobrado em src/som/tocador.test.ts.
 */
export async function ouvirPrimeiroSom(page: Page, tocar: () => Promise<void>) {
  await page.evaluate(() => {
    const agora = performance.now();
    performance.now = () => agora;
  });
  await tocar();
  await expect.poll(() => sonsOuvidos(page)).toBe(1);
  // O relógio do navegador, que estava por baixo.
  await page.evaluate(() => Reflect.deleteProperty(performance, 'now'));
}

/** O silêncio desde o último som, em segundos do relógio do áudio. */
export const silencioAgora = (page: Page) =>
  page.evaluate(() => {
    const { volumes } = (window as unknown as ComEscuta).escuta;
    return (volumes.length - 1 - volumes.findLastIndex((volume) => volume >= 0.003)) / 100;
  });

/** Cada trecho da fita: o volume maior, quando ele se cala, em segundos, e o que sobra depois de 0,53. */
export const lerFita = (page: Page) =>
  page.evaluate(
    ({ quantos, duracao }) => {
      const { fita } = (window as unknown as ComEscuta).escuta;
      if (!fita) throw new Error('a fita ainda não está pronta');
      const amostras = fita.getChannelData(0);
      return Array.from({ length: quantos }, (_, i) => {
        const trecho = amostras.subarray(
          Math.round(i * duracao * fita.sampleRate),
          Math.round((i + 1) * duracao * fita.sampleRate),
        );
        const volumes = [...trecho].map(Math.abs);
        return {
          volume: volumes.reduce((maior, volume) => Math.max(maior, volume), 0),
          fim: volumes.findLastIndex((volume) => volume > 0.003) / fita.sampleRate,
          sobra: Math.max(...volumes.slice(Math.round(0.53 * fita.sampleRate))),
        };
      });
    },
    { quantos: TRECHOS.length, duracao: DURACAO },
  );
