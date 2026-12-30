import { olho } from '../movimento/contas';
import './bot.css';

const DE_FRENTE = { giro: 0, inclina: 0 };
const ESQUERDO = olho(-1, DE_FRENTE);
const DIREITO = olho(1, DE_FRENTE);

/** Os pares de cor do corpo e dos olhos. Em Dúvidas, eles saem das cores do bloco, em duvidas.css. */
export type CorDoBot = 'cobalto' | 'mostarda' | 'laranja' | 'verde' | 'tinta';

/**
 * O bot parado, igual no build e no navegador. É enfeite: não recebe foco nem é anunciado.
 * A seção define o tamanho (--bd) e o ponto do chão em que ele pisa (--x e --y), no estilo dela.
 */
export function Bot({ cor }: { cor: CorDoBot }) {
  return (
    <span className={`bot bot-${cor}`} data-som="bot" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="98" />
        <path d={ESQUERDO} />
        <path d={DIREITO} />
      </svg>
    </span>
  );
}
