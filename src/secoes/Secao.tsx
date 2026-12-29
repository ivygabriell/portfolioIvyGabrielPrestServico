import type { ReactNode } from 'react';
import { tituloQueSobe } from '../movimento/letras';
import './secao.css';

interface Props {
  id: string;
  titulo: string;
  apoio?: string;
  children?: ReactNode;
}

/** A moldura de uma seção: a cabeça e o que vier embaixo. */
export function Secao({ id, titulo, apoio, children }: Props) {
  return (
    <section id={id} className="secao">
      <div className="secao-cabeca">
        <h2 ref={tituloQueSobe}>{titulo}</h2>
        {apoio !== undefined && <p>{apoio}</p>}
      </div>
      {children}
    </section>
  );
}
