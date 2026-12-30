import type { Categoria } from './lista.textos';

/** A prévia mostra tudo; a produção, só o trabalho com endereço e a categoria que tem algum (R-17). */
export const soOsVisiveis = (lista: Categoria[], previa: boolean): Categoria[] =>
  lista
    .map((categoria) => ({
      ...categoria,
      trabalhos: categoria.trabalhos.filter(({ endereco }) => previa || endereco !== ''),
    }))
    .filter(({ trabalhos }) => trabalhos.length > 0);
