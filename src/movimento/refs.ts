// O movimento comum, pronto para o ref (R-21). Só o nome está na abertura: o código chega depois.
import { refQueChega } from './depois';
// O estilo fica na abertura, no lugar de sempre: os das seções vêm depois dele.
import './movimento.css';

/** Os filhos do grupo entram um depois do outro: `<ul ref={blocosEmSequencia}>`. */
export const blocosEmSequencia = refQueChega('blocosEmSequencia');
/** As letras do botão giram uma vez quando o mouse chega, e o ícone balança. */
export const letrasQueGiram = refQueChega('letrasQueGiram');
/** O logo do rodapé se forma letra por letra. */
export const logoQueSobe = refQueChega('logoQueSobe');
/** As letras do título sobem de trás da linha: `<h2 ref={tituloQueSobe}>`. */
export const tituloQueSobe = refQueChega('tituloQueSobe');
