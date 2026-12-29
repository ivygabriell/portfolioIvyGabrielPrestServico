import { useContext, type ReactNode, type RefCallback } from 'react';
import { LinkDaConversa, fecharMenu, pedirAviso } from '../conversa';
import { letrasQueGiram } from '../movimento/letras';
import './botao.css';

interface Props {
  className: string;
  children: ReactNode;
  ref?: RefCallback<HTMLElement>;
}

/** A ação principal, com qualquer aparência: o link da conversa ou, sem o número, o aviso. */
export function AcaoConversa({ className, children, ref }: Props) {
  const link = useContext(LinkDaConversa);
  if (link === undefined)
    return (
      <button type="button" className={className} onClick={pedirAviso} ref={ref}>
        {children}
      </button>
    );
  return (
    <a
      className={className}
      href={link}
      data-conversa=""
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
    <AcaoConversa className="botao" ref={letrasQueGiram}>
      <IconeConversa />
      {texto}
    </AcaoConversa>
  );
}
