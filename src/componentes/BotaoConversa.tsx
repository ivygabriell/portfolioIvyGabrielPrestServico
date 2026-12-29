import { useContext, type ReactNode, type RefCallback } from 'react';
import { LinkDaConversa, fecharMenu, pedirAviso } from '../conversa';
import { letrasQueGiram } from '../movimento/letras';
import './botao.css';

interface Props {
  className: string;
  children: ReactNode;
  /** O som do clique (src/som/LEIA.md). Sem ele, o toque curto. */
  'data-som'?: 'comeca';
  ref?: RefCallback<HTMLElement>;
}

/** A ação principal, com qualquer aparência: o link da conversa ou, sem o número, o aviso. */
export function AcaoConversa({ className, children, 'data-som': som, ref }: Props) {
  const link = useContext(LinkDaConversa);
  if (link === undefined)
    return (
      <button type="button" className={className} data-som={som} onClick={pedirAviso} ref={ref}>
        {children}
      </button>
    );
  return (
    <a
      className={className}
      href={link}
      data-conversa=""
      data-som={som}
      target="_blank"
      rel="noopener noreferrer"
      onClick={fecharMenu}
      ref={ref}
    >
      {children}
    </a>
  );
}

export function IconeConversa() {
  return (
    <svg className="icone-conversa" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5" />
    </svg>
  );
}

/** O botão "Vamos começar", com o ícone. O do cabeçalho, no computador, não tem ícone. */
export function BotaoConversa({ texto }: { texto: string }) {
  return (
    <AcaoConversa className="botao" data-som="comeca" ref={letrasQueGiram}>
      <IconeConversa />
      {texto}
    </AcaoConversa>
  );
}
