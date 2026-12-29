// Quando os quatro fluxos da automação andam (R-08). O movimento em si é da tela, no estilo dela.
import { useEffect, useRef, useState } from 'react';
import { quandoCalma } from '../../movimento/calma';

/** Avisa se a cena está à vista: na tela e com a aba aberta. A volta desliga. */
function acompanharVista(cena: Element, avisar: (aVista: boolean) => void): () => void {
  let naTela = false;
  const conferir = () => avisar(naTela && !document.hidden);
  const observador = new IntersectionObserver((avisos) => {
    naTela = avisos.at(-1)?.isIntersecting ?? naTela;
    conferir();
  });
  observador.observe(cena);
  document.addEventListener('visibilitychange', conferir);
  return () => {
    observador.disconnect();
    document.removeEventListener('visibilitychange', conferir);
  };
}

/** Os fluxos começam uma vez, à vista e com a rolagem calma, e só andam com a frase deles aberta. */
export function useFluxos(aberta: boolean) {
  const cena = useRef<HTMLDivElement>(null);
  const [comecou, setComecou] = useState(false);
  const [aVista, setAVista] = useState(false);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (!cena.current) return;
    const desligarComeco = quandoCalma(cena.current, () => setComecou(true));
    const desligarVista = acompanharVista(cena.current, setAVista);
    return () => {
      desligarComeco();
      desligarVista();
    };
  }, []);

  function alternar() {
    // Numa tela baixa, a cena que volta a andar pode estar acima do botão.
    if (pausado) cena.current?.scrollIntoView({ block: 'nearest' });
    setPausado(!pausado);
  }

  const andando = aberta && aVista && !pausado;
  const classe = comecou ? ` fluxos-andando${andando ? '' : ' fluxos-pausados'}` : '';
  return { cena, classe, pausado, alternar };
}
