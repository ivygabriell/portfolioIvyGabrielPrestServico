// A fita (R-22): todos os sons gravados uma vez, em silêncio. Tocar depois é só ler um trecho, e o
// computador ocupado não faz o som estalar. O navegador grava fora da linha da página.
// https://developer.mozilla.org/docs/Web/API/OfflineAudioContext
import { criarInstrumentos } from './instrumentos';
import { DURACAO, type Trecho } from './trechos';

const AMOSTRAS_POR_SEGUNDO = 44_100;
/** O fim de cada trecho esmaece, para o eco não cortar nem passar para o som seguinte. */
const ESMAECER = { de: DURACAO - 0.13, ate: DURACAO - 0.03 };
/** Uma folga antes de cada som, em segundos: o volume já chegou ao lugar. */
const FOLGA = 0.002;

/** Grava os trechos, um depois do outro, na ordem dada. */
export function gravarFita(trechos: Trecho[]): Promise<AudioBuffer> {
  const total = Math.ceil(trechos.length * DURACAO * AMOSTRAS_POR_SEGUNDO);
  const gravador = new OfflineAudioContext(1, total, AMOSTRAS_POR_SEGUNDO);
  const volume = gravador.createGain();
  volume.connect(gravador.destination);
  const tocar = criarInstrumentos(gravador, volume);
  trechos.forEach(({ som, nota }, i) => {
    const inicio = i * DURACAO;
    volume.gain.setValueAtTime(1, inicio);
    volume.gain.setValueAtTime(1, inicio + ESMAECER.de);
    volume.gain.linearRampToValueAtTime(0, inicio + ESMAECER.ate);
    tocar(som, inicio + FOLGA, nota);
  });
  return gravador.startRendering();
}
