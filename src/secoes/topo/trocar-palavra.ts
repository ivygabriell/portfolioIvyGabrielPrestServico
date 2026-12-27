const SAIDA = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/**
 * Anima a troca da palavra: as letras antigas sobem, as novas vêm de baixo e a pílula vai da largura
 * antiga à nova. O estilo já traz o fim, com a palavra antiga escondida: por isso, com movimento
 * reduzido, não há o que fazer. Devolve o que interrompe a troca.
 */
export function trocarPalavra(pilula: HTMLElement, larguraAntes: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
  const largura = pilula.animate(
    [{ width: `${larguraAntes}px` }, { width: `${pilula.getBoundingClientRect().width}px` }],
    { duration: 500, easing: SAIDA },
  );
  return () => [...saem, ...entram, largura].forEach((animacao) => animacao.cancel());
}
