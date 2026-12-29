import type { ReactNode } from 'react';
import './aparelho.css';

const classes = (...nomes: (string | undefined)[]) => nomes.filter(Boolean).join(' ');

interface PropsDoQuadro {
  /** quadro-notebook, quadro-celular ou uma classe da tela, com --quadro-largura e --quadro-altura. */
  className: string;
  children: ReactNode;
}

/** O espaço em que os aparelhos são desenhados. Ele encolhe inteiro com a largura do lugar. */
export function Quadro({ className, children }: PropsDoQuadro) {
  return (
    <span className={classes('quadro', className)}>
      <span className="quadro-desenho">{children}</span>
    </span>
  );
}

interface PropsDoAparelho {
  /** A classe com o lugar (--x e --y) e a escala (--s) no quadro. Sem ela, no canto e inteiro. */
  lugar?: string;
  /** A classe da tela. */
  className?: string;
  children: ReactNode;
}

/** 640 × 400 no quadro. A tela tem a largura de --largura-da-tela, ou a da faixa do quadro. */
export function Notebook({ lugar, className, children }: PropsDoAparelho) {
  return (
    <span className={classes('notebook', lugar)}>
      <span className="notebook-base" />
      <span className={classes('tela tela-de-notebook', className)}>{children}</span>
    </span>
  );
}

/** 236 × 490 no quadro. A tela tem sempre 390 × 845. */
export function Celular({ lugar, className, children }: PropsDoAparelho) {
  return (
    <span className={classes('celular', lugar)}>
      <span className={classes('tela tela-de-celular', className)}>{children}</span>
    </span>
  );
}
