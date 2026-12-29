// O caminho do bot até o lugar vago (R-20), sem tela. Os tempos, em milissegundos, e as alturas, em
// pixels, são os do protótipo aprovado.
import { suaviza } from '../../movimento/contas';

/** Um ponto do chão. */
export interface Lugar {
  x: number;
  y: number;
}

export interface Passo extends Lugar {
  /** O lugar em que ele está ou para onde vai, de 0 a 3. */
  parada: number;
  noAr: boolean;
}

const QUEDA = 500;
interface Salto {
  sai: number;
  dura: number;
  altura: number;
}
const AO_SEGUNDO: Salto = { sai: 1200, dura: 520, altura: 46 };
const AO_TERCEIRO: Salto = { sai: 2080, dura: 520, altura: 46 };
const ENTRADA: Salto = { sai: 3080, dura: 620, altura: 70 };

/** Menos de 5 s, com a resposta dos blocos: a cena não precisa de um botão que a pause (WCAG 2.2.2). */
export const DURACAO = ENTRADA.sai + ENTRADA.dura;

/** Onde o bot está: cai do alto no primeiro lugar, espia nos três e entra no último. */
export function noPercurso(
  ms: number,
  [primeiro, segundo, terceiro, vago]: [Lugar, Lugar, Lugar, Lugar],
  alto: number,
): Passo {
  if (ms >= ENTRADA.sai) return { ...entrar(ms, terceiro, vago), parada: 3 };
  if (ms >= AO_TERCEIRO.sai) return { ...saltar(ms, AO_TERCEIRO, segundo, terceiro), parada: 2 };
  if (ms >= AO_SEGUNDO.sai) return { ...saltar(ms, AO_SEGUNDO, primeiro, segundo), parada: 1 };
  const avanco = Math.min(1, ms / QUEDA);
  const y = primeiro.y - alto * (1 - avanco * avanco);
  return { x: primeiro.x, y, parada: 0, noAr: avanco < 1 };
}

function saltar(ms: number, { sai, dura, altura }: Salto, de: Lugar, ate: Lugar) {
  const avanco = Math.min(1, (ms - sai) / dura);
  const arco = 4 * avanco * (1 - avanco) * altura;
  return {
    x: de.x + (ate.x - de.x) * suaviza(avanco),
    y: de.y + (ate.y - de.y) * avanco - arco,
    noAr: avanco < 1,
  };
}

/** O último salto demora no alto e cai depressa, como quem acha o lugar. */
function entrar(ms: number, de: Lugar, ate: Lugar) {
  const avanco = Math.min(1, (ms - ENTRADA.sai) / ENTRADA.dura);
  const arco = avanco < 1 ? Math.sin(Math.PI * avanco) * ENTRADA.altura : 0;
  return {
    x: de.x + (ate.x - de.x) * suaviza(avanco),
    y: de.y + (ate.y - de.y) * avanco ** 3 - arco,
    noAr: avanco < 1,
  };
}
