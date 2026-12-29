import { useSyncExternalStore } from 'react';
import './botao-de-ajuste.css';
import './botao-de-tema.css';
import { acompanharTema, temaEscuro, trocarTema } from './tema';

/** O build não sabe o tema do aparelho: o HTML pronto diz "claro", e o navegador corrige. */
const NO_BUILD = () => false;

export function BotaoDeTema({ nome }: { nome: string }) {
  const escuro = useSyncExternalStore(acompanharTema, temaEscuro, NO_BUILD);
  return (
    <button
      type="button"
      className="botao-de-ajuste botao-de-tema"
      data-som="proprio"
      aria-label={nome}
      aria-pressed={escuro}
      onClick={({ currentTarget }) => trocarTema(currentTarget)}
    >
      {/* Quem escolhe o desenho é o estilo: antes de o script chegar, ele já é o certo. */}
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="botao-de-tema-lua" d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
        <path
          className="botao-de-tema-sol"
          d="M7.5 12a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"
        />
      </svg>
    </button>
  );
}
