// Quais trabalhos aparecem em cada versão do site (R-17).
import { expect, it } from 'vitest';
import { LISTA, type Categoria, type Trabalho } from './lista.textos';
import { soOsVisiveis } from './visiveis';

const trabalho = (nome: string, endereco: string): Trabalho => ({
  tela: 'atendimento',
  endereco,
  textos: { 'pt-BR': { nome, frase: '' }, en: { nome, frase: '' } },
});
const POUCOS: Categoria[] = [
  {
    id: 'sistemas',
    cor: 'mostarda',
    trabalhos: [trabalho('Com site', 'https://loja.example/'), trabalho('Sem site', '')],
  },
  { id: 'aplicativos', cor: 'cobalto', trabalhos: [trabalho('Também sem', '')] },
];

const nomes = (categorias: Categoria[]) =>
  categorias.map(({ id, trabalhos }) => [id, trabalhos.map(({ textos }) => textos.en.nome)]);

it('R-17: a prévia mostra também o trabalho sem endereço', () => {
  expect(nomes(soOsVisiveis(POUCOS, true))).toEqual([
    ['sistemas', ['Com site', 'Sem site']],
    ['aplicativos', ['Também sem']],
  ]);
});

it('R-17: a produção esconde o trabalho sem endereço e a categoria que fica vazia', () => {
  expect(nomes(soOsVisiveis(POUCOS, false))).toEqual([['sistemas', ['Com site']]]);
});

it('R-17: todo endereço da lista está vazio ou é completo, com https', () => {
  const enderecos = LISTA.flatMap(({ trabalhos }) => trabalhos.map(({ endereco }) => endereco));
  expect(enderecos.filter((endereco) => !/^(https:\/\/[^ ]+)?$/.test(endereco))).toEqual([]);
});
