import { useEffect, useState } from 'react';
import { DURACAO_DO_AVISO, PEDIDO } from '../orcamento';
import './aviso.css';

/** A região existe vazia desde o começo: o leitor de tela só anuncia o que muda dentro dela. */
export function Aviso({ texto }: { texto: string }) {
  const [{ vez, aVista }, mudar] = useState({ vez: 0, aVista: false });

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    const mostrar = () => {
      clearTimeout(espera);
      mudar((antes) => ({ vez: antes.vez + 1, aVista: true }));
      espera = setTimeout(() => mudar((antes) => ({ ...antes, aVista: false })), DURACAO_DO_AVISO);
    };
    addEventListener(PEDIDO, mostrar);
    return () => {
      clearTimeout(espera);
      removeEventListener(PEDIDO, mostrar);
    };
  }, []);

  return (
    <p role="status" className={aVista ? 'aviso aviso-a-vista' : 'aviso'}>
      {/* A key troca o elemento a cada toque, e o mesmo texto é anunciado de novo. */}
      {vez > 0 && <span key={vez}>{texto}</span>}
    </p>
  );
}
