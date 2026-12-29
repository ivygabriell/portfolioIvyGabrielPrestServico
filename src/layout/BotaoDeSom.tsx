import { useSyncExternalStore } from 'react';
import { tocador } from '../som';
import './botao-de-ajuste.css';
import './botao-de-som.css';

/** O site começa com o som ligado, e o HTML pronto já diz isso. */
const NO_BUILD = () => true;

export function BotaoDeSom({ nome }: { nome: string }) {
  const ligado = useSyncExternalStore(tocador.acompanhar, tocador.ligado, NO_BUILD);
  return (
    <button
      type="button"
      className="botao-de-ajuste botao-de-som"
      data-som="proprio"
      aria-label={nome}
      aria-pressed={ligado}
      onClick={tocador.alternar}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5z" />
        <path
          className="botao-de-som-ondas"
          d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.5a7.8 7.8 0 0 1 0 11"
        />
        <path className="botao-de-som-mudo" d="M16 9.5l5 5M21 9.5l-5 5" />
      </svg>
    </button>
  );
}
