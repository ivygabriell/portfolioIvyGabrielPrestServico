const SAIDA = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/**
 * Anima a troca da palavra: as letras antigas sobem, as novas vêm de baixo e a pílula vai da largura
 * antiga à nova. O estilo já traz o fim, com a palavra antiga escondida: por isso, com movimento
 * reduzido, não há o que fazer, e ligá-lo no meio só interrompe a troca. Devolve o que a interrompe.
 */
export function trocarPalavra(pilula: HTMLElement, larguraAntes: number) {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduzido.matches) return;
  const saem = [...pilula.querySelectorAll('.topo-sai i')].map((letra, k) =>
    letra.animate(
      [
        { transform: 'none', visibility: 'visible' },
        { transform: 'translateY(-110%)', visibility: 'visible' },
      ],
      { duration: 260, delay: k * 14, fill: 'backwards', easing: 'ease-in' },
    ),
  );
  const entram = [...pilula.querySelectorAll('.topo-entra i')].map((letra, k) =>
    letra.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], {
      duration: 420,
      delay: 140 + k * 18,
      fill: 'backwards',
      easing: SAIDA,
    }),
  );
  // As duas larguras são lidas antes de a pílula começar a mudar.
  const larguraDepois = pilula.getBoundingClientRect().width;
  const daPalavra = [...pilula.querySelectorAll('.topo-entra')].map((palavra) => {
    const { width } = palavra.getBoundingClientRect();
    // Com a pílula ainda estreita, a palavra nova quebraria a linha: ela já tem a largura do fim.
    return palavra.animate([{ width: `${width}px` }, { width: `${width}px` }], 500);
  });
  const daPilula = pilula.animate(
    [{ width: `${larguraAntes}px` }, { width: `${larguraDepois}px` }],
    { duration: 500, easing: SAIDA },
  );
  const interromper = () =>
    [...saem, ...entram, ...daPalavra, daPilula].forEach((animacao) => animacao.cancel());
  const conferir = () => {
    if (reduzido.matches) interromper();
  };
  reduzido.addEventListener('change', conferir);
  return () => {
    reduzido.removeEventListener('change', conferir);
    interromper();
  };
}
