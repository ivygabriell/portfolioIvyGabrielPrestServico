// Os trabalhos de uma página, na língua dela (R-17). O build os tira da LISTA e os põe no HTML; o
// navegador os lê de lá. Assim, a lista não pesa no JavaScript, tenha quantos trabalhos tiver.
import { createContext } from 'react';
import type { Idioma } from '../../textos/tipos';
import type { Categoria, Trabalho } from './lista.textos';
import { soOsVisiveis } from './visiveis';

export interface TrabalhoDaPagina extends Pick<Trabalho, 'tela' | 'endereco'> {
  nome: string;
  frase: string;
}
export interface CategoriaDaPagina extends Pick<Categoria, 'id' | 'cor'> {
  trabalhos: TrabalhoDaPagina[];
}

/** A lista que o build põe no HTML. A produção esconde o trabalho sem endereço. */
export const montarLista = (
  lista: Categoria[],
  idioma: Idioma,
  previa: boolean,
): CategoriaDaPagina[] =>
  soOsVisiveis(lista, previa).map((categoria) => ({
    ...categoria,
    trabalhos: categoria.trabalhos.map(({ textos, ...trabalho }) => ({
      ...trabalho,
      ...textos[idioma],
    })),
  }));

/** O texto da parte. Sem ela, vazio: o React então acusa a diferença com o HTML. */
const textoDe = (cartao: Element, parte: string) => cartao.querySelector(parte)?.textContent ?? '';

/** A mesma lista, do HTML pronto. O Trabalhos.tsx põe nele as marcas que ela lê. */
export const lerLista = (pagina: ParentNode): CategoriaDaPagina[] =>
  [...pagina.querySelectorAll<HTMLElement>('.trabalhos-categoria')].map((categoria) => ({
    id: categoria.dataset.id as CategoriaDaPagina['id'],
    cor: categoria.dataset.cor as CategoriaDaPagina['cor'],
    trabalhos: [...categoria.querySelectorAll<HTMLElement>('.trabalho')].map((cartao) => ({
      tela: cartao.dataset.tela as TrabalhoDaPagina['tela'],
      endereco: cartao.querySelector('a.trabalho-acao')?.getAttribute('href') ?? '',
      nome: textoDe(cartao, '.trabalho-texto h4'),
      frase: textoDe(cartao, '.trabalho-texto p'),
    })),
  }));

export const ListaDaPagina = createContext<CategoriaDaPagina[]>([]);
