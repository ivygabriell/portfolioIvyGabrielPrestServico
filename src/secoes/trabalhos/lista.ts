// Os trabalhos de cada categoria (R-17). Para acrescentar um, ponha uma linha na categoria e o nome e
// a frase dele em pt.ts e en.ts, na mesma ordem. A janela se ajeita à quantidade.
import type { Textos } from '../../textos/tipos';

type TextosDaSecao = Textos['trabalhos'];
export type NomeDoTrabalho = keyof TextosDaSecao['itens'];
export type Cor = 'mostarda' | 'cobalto' | 'laranja' | 'lilas' | 'verde';

export interface Categoria {
  id: keyof TextosDaSecao['categorias'];
  cor: Cor;
  trabalhos: {
    /** A tela de exemplo, que é também a chave dos textos. */
    tela: NomeDoTrabalho;
    /** Onde mora o site do trabalho. Vazio enquanto ele não existe. */
    endereco: string;
  }[];
}

const CATEGORIAS: Categoria[] = [
  {
    id: 'sistemas',
    cor: 'mostarda',
    trabalhos: [
      { tela: 'oficina', endereco: '' },
      { tela: 'sistema', endereco: '' },
      { tela: 'integra', endereco: '' },
    ],
  },
  {
    id: 'aplicativos',
    cor: 'cobalto',
    trabalhos: [
      { tela: 'app', endereco: '' },
      { tela: 'rotina', endereco: '' },
    ],
  },
  {
    id: 'sites',
    cor: 'laranja',
    trabalhos: [
      { tela: 'site', endereco: '' },
      { tela: 'pousada', endereco: '' },
      { tela: 'cafe', endereco: '' },
    ],
  },
  {
    id: 'paineis',
    cor: 'lilas',
    trabalhos: [
      { tela: 'painel', endereco: '' },
      { tela: 'producao', endereco: '' },
    ],
  },
  {
    id: 'atendimento',
    cor: 'verde',
    trabalhos: [
      { tela: 'atendimento', endereco: '' },
      { tela: 'pizza', endereco: '' },
    ],
  },
];

/**
 * As categorias com os textos na língua da página. A prévia mostra todas; a produção, só o trabalho
 * que já tem endereço e a categoria que tem algum.
 */
export function montarCategorias(
  { categorias, itens }: TextosDaSecao,
  previa: boolean,
  lista: Categoria[] = CATEGORIAS,
) {
  return lista
    .map(({ id, cor, trabalhos }) => ({
      id,
      cor,
      nome: categorias[id],
      trabalhos: trabalhos
        .filter(({ endereco }) => previa || endereco !== '')
        .map((trabalho) => ({ ...trabalho, ...itens[trabalho.tela] })),
    }))
    .filter(({ trabalhos }) => trabalhos.length > 0);
}

export type CategoriaMontada = ReturnType<typeof montarCategorias>[number];

export const contar = ({ um, varios }: TextosDaSecao['contagem'], quantos: number) =>
  quantos === 1 ? um : varios.replace('{n}', String(quantos));
