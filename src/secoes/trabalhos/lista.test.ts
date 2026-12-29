// Quais trabalhos aparecem em cada versão do site (R-17).
import { expect, it } from 'vitest';
import { pt } from '../../textos/pt';
import { contar, montarCategorias, type Categoria } from './lista';

const LISTA: Categoria[] = [
  {
    id: 'sistemas',
    cor: 'mostarda',
    trabalhos: [
      { tela: 'oficina', endereco: 'https://oficina.example/' },
      { tela: 'sistema', endereco: '' },
    ],
  },
  { id: 'aplicativos', cor: 'cobalto', trabalhos: [{ tela: 'app', endereco: '' }] },
];

const resumo = (previa: boolean) =>
  montarCategorias(pt.trabalhos, previa, LISTA).map(({ nome, trabalhos }) => [
    nome,
    trabalhos.map((trabalho) => trabalho.nome),
  ]);

it('R-17: a prévia mostra também o trabalho sem endereço', () => {
  expect(resumo(true)).toEqual([
    ['Sistemas', ['Sistema da oficina', 'Pedidos da loja']],
    ['Aplicativos', ['Visitas da equipe']],
  ]);
});

it('R-17: a produção esconde o trabalho sem endereço e a categoria que fica vazia', () => {
  expect(resumo(false)).toEqual([['Sistemas', ['Sistema da oficina']]]);
});

it('R-17: os doze trabalhos aprovados estão nas cinco categorias, na ordem', () => {
  const quantos = montarCategorias(pt.trabalhos, true).map(({ nome, trabalhos }) => [
    nome,
    trabalhos.length,
  ]);
  expect(quantos).toEqual([
    ['Sistemas', 3],
    ['Aplicativos', 2],
    ['Sites', 3],
    ['Painéis', 2],
    ['Atendimento', 2],
  ]);
});

it('R-17: todo texto de trabalho está em uma categoria, e só em uma', () => {
  const nomes = montarCategorias(pt.trabalhos, true).flatMap(({ trabalhos }) =>
    trabalhos.map(({ nome }) => nome),
  );
  expect(nomes).toEqual(Object.values(pt.trabalhos.itens).map(({ nome }) => nome));
});

it('R-17: um trabalho é contado no singular', () => {
  expect(contar(pt.trabalhos.contagem, 1)).toBe('1 trabalho');
});

it('R-17: mais de um trabalho é contado no plural', () => {
  expect(contar(pt.trabalhos.contagem, 3)).toBe('3 trabalhos');
});
