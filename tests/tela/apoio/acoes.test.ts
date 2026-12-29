// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { errosDosLugares, lugaresDe } from './acoes';

const HOJE = ['cabecalho', 'topo', 'orcamento', 'rodape'];

it('cada ação é achada no lugar dela', () => {
  document.body.innerHTML = `
    <header><nav><ul><li><a>menu</a></li></ul></nav><a>cabeçalho</a></header>
    <main>
      <section class="topo"><a>topo</a></section>
      <section id="servicos"><ul><li><a>1</a></li><li><a>2</a></li></ul></section>
      <section id="duvidas"><ul><li><a>num item</a></li></ul></section>
      <a>solta</a>
    </main>
    <footer><p><a>rodapé</a></p></footer>`;
  expect(lugaresDe([...document.querySelectorAll('a')])).toEqual([
    'menu',
    'cabecalho',
    'topo',
    'servicos, frase 1',
    'servicos, frase 2',
    'duvidas',
    'fora das seções',
    'rodape',
  ]);
});

it('os lugares de hoje passam', () => {
  expect(errosDosLugares(HOJE, HOJE)).toEqual([]);
});

it('uma seção nova com o botão dela passa, sem mudar o teste', () => {
  expect(errosDosLugares([...HOJE, 'como', 'duvidas'], HOJE)).toEqual([]);
});

it('Serviços passa com um botão em cada frase', () => {
  expect(errosDosLugares([...HOJE, 'servicos, frase 1', 'servicos, frase 2'], HOJE)).toEqual([]);
});

it('o botão que falta no rodapé é acusado', () => {
  expect(errosDosLugares(['cabecalho', 'topo', 'orcamento'], HOJE)).toEqual(['falta: rodape']);
});

it('o segundo botão de uma seção é acusado', () => {
  expect(errosDosLugares([...HOJE, 'como', 'como'], HOJE)).toEqual(['repetido: como']);
});

it('o segundo botão da mesma frase de Serviços é acusado', () => {
  const lugares = [...HOJE, 'servicos, frase 1', 'servicos, frase 1'];
  expect(errosDosLugares(lugares, HOJE)).toEqual(['repetido: servicos, frase 1']);
});

it('um botão fora das seções ou no menu fechado é acusado', () => {
  expect(errosDosLugares([...HOJE, 'menu', 'fora das seções'], HOJE)).toEqual([
    'a mais: menu',
    'a mais: fora das seções',
  ]);
});
