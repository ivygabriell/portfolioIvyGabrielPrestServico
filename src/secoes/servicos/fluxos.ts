// Quando os quatro fluxos da automação andam (R-08). O movimento em si é da tela, no estilo dela.
import { useEffect, useRef, useState } from 'react';
import { quandoCalma } from '../../movimento/calma';
import { quandoParar } from './quando-parar';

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

/**
 * Os fluxos começam uma vez, com metade da cena à vista ou com a rolagem parada num pedaço dela, e
 * só andam com a frase deles aberta.
 */
export function useFluxos(aberta: boolean) {
  const cena = useRef<HTMLDivElement>(null);
  const [comecou, setComecou] = useState(false);
  const [aVista, setAVista] = useState(false);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (!cena.current) return;
    const comecar = () => setComecou(true);
    const desligarCalma = quandoCalma(cena.current, comecar);
    const desligarParada = quandoParar(cena.current, comecar);
    const desligarVista = acompanharVista(cena.current, setAVista);
    return () => {
      desligarCalma();
      desligarParada();
      desligarVista();
    };
  }, []);

  function alternar() {
    // Numa tela baixa, a cena que volta a andar pode estar toda acima do botão. Com um pedaço dela à
    // vista, rolar poderia tirar da tela o botão, que está com o foco.
    const { top = 0, bottom = 0 } = cena.current?.getBoundingClientRect() ?? {};
    if (pausado && (bottom <= 0 || top >= innerHeight))
      cena.current?.scrollIntoView({ block: 'nearest' });
    setPausado(!pausado);
  }

  const andando = aberta && aVista && !pausado;
  const classe = comecou ? ` fluxos-andando${andando ? '' : ' fluxos-pausados'}` : '';
  return { cena, classe, pausado, alternar };
}
