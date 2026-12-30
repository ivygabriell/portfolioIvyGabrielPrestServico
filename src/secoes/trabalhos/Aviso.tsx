import { useEffect, useRef, useState } from 'react';
import { DURACAO_DO_AVISO } from '../../conversa';

/** O aviso do trabalho sem endereço, só na prévia. O do src/layout/ diz sempre o texto do WhatsApp. */
export function useAviso() {
  const [{ vez, texto, aVista }, mudar] = useState({ vez: 0, texto: '', aVista: false });
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  const avisar = (novo: string) => {
    clearTimeout(espera.current);
    mudar((antes) => ({ vez: antes.vez + 1, texto: novo, aVista: true }));
    espera.current = setTimeout(
      () => mudar((antes) => ({ ...antes, aVista: false })),
      DURACAO_DO_AVISO,
    );
  };
  // A região existe vazia desde o começo: o leitor de tela só anuncia o que muda dentro dela. Sem o
  // papel status, que é o do aviso da página toda.
  const aviso = (
    <div aria-live="polite" className={aVista ? 'aviso aviso-a-vista' : 'aviso'}>
      {/* A key troca o elemento a cada clique, e o mesmo texto é anunciado de novo. */}
      {vez > 0 && <span key={vez}>{texto}</span>}
    </div>
  );
  return { avisar, aviso };
}
