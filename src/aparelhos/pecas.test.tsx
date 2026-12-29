// @vitest-environment jsdom
// As peças das telas de sistema (R-07, R-14, R-15), antes de uma tela as usar. O contrato está em
// LEIA.md. O que vale para toda tela está em aparelhos.test.tsx.
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import {
  Cabeca,
  Indicadores,
  Inicial,
  ItemDaLista,
  Marca,
  Menu,
  Pessoa,
  type DadosDoIndicador,
} from './pecas';

function montar(peca: ReactNode) {
  const lugar = document.createElement('div');
  lugar.innerHTML = renderToStaticMarkup(peca);
  return lugar;
}
const textosDe = (lugar: Element, seletor: string) =>
  [...lugar.querySelectorAll(seletor)].map((parte) => parte.textContent);
const tracoDe = (lugar: Element, seletor: string) =>
  lugar.querySelector(`${seletor} path`)?.getAttribute('d');

const MENU = (
  <Menu
    marca={{ nome: 'Empresa', icone: 'caixas', cor: 'laranja' }}
    itens={[
      { icone: 'casa', nome: 'Início' },
      { icone: 'folha', nome: 'Pedidos', quantos: 12 },
    ]}
    atual="Pedidos"
    usuario={{ nome: 'Rui Teles', papel: 'Administração' }}
  />
);

const indicador = (nome: string, outros: Partial<DadosDoIndicador> = {}): DadosDoIndicador => ({
  nome,
  valor: '12',
  apoio: '2 novos hoje',
  cor: 'verde',
  serie: [1, 3, 2],
  ...outros,
});

it('R-07: o menu destaca só o item aberto e conta só o item que tem número', () => {
  const lugar = montar(MENU);
  expect(textosDe(lugar, '.tela-menu-itens > span')).toEqual(['Início', 'Pedidos12']);
  expect(textosDe(lugar, '.tela-menu-atual')).toEqual(['Pedidos12']);
  expect(textosDe(lugar, '.tela-menu-itens small')).toEqual(['12']);
});

it('R-07: o menu diz a empresa e quem usa a tela', () => {
  const lugar = montar(MENU);
  expect(textosDe(lugar, '.tela-marca')).toEqual(['Empresa']);
  expect(textosDe(lugar, '.tela-menu-usuario')).toEqual(['Rui TelesAdministração']);
});

it('R-15: o menu inteiro é um detalhe, que pode sair na tela pequena', () => {
  expect(montar(MENU).querySelector('.tela-menu')?.matches('.tela-detalhe')).toBe(true);
});

it('R-07: sem busca, o alto da tela traz só o título, o apoio e a ação', () => {
  const lugar = montar(<Cabeca titulo="Pedidos" apoio="Hoje" acao="Novo" />);
  expect(lugar.textContent).toBe('PedidosHojeNovo');
  expect(lugar.querySelector('.tela-busca')).toBeNull();
});

it('R-15: a busca traz o atalho e é um detalhe', () => {
  const busca = { texto: 'Buscar', atalho: '⌘ K' };
  const lugar = montar(<Cabeca titulo="Pedidos" apoio="Hoje" acao="Novo" busca={busca} />);
  expect(textosDe(lugar, '.tela-detalhe.tela-busca')).toEqual(['Buscar⌘ K']);
});

it('R-07: a ação do alto troca de ícone', () => {
  const comMais = montar(<Cabeca titulo="Vendas" apoio="Hoje" acao="Novo" />);
  const comBaixa = montar(<Cabeca titulo="Vendas" apoio="Hoje" acao="Baixar" icone="baixa" />);
  expect(tracoDe(comMais, '.tela-botao')).toBe('M12 5v14M5 12h14');
  expect(tracoDe(comBaixa, '.tela-botao')).toBe('M12 4v11M7 11l5 5 5-5M5 20h14');
});

it('R-07: a pessoa traz a inicial do nome, que não conta como texto da tela', () => {
  const lugar = montar(<Pessoa nome="Otávio Reis" apoio="1 mesa" cor="azul" />);
  expect(lugar.querySelector('.tela-inicial-azul')?.getAttribute('data-inicial')).toBe('O');
  expect(lugar.textContent).toBe('Otávio Reis1 mesa');
});

it('R-07: a marca traz o símbolo na cor pedida', () => {
  const lugar = montar(<Marca nome="Sua empresa" icone="casa" cor="cobalto" />);
  expect(lugar.querySelector('.tela-marca .tela-selo-cobalto')).not.toBeNull();
  expect(lugar.textContent).toBe('Sua empresa');
});

it('R-15: só o terceiro número é um detalhe', () => {
  const lugar = montar(
    <Indicadores itens={[indicador('Abertos'), indicador('Prontos'), indicador('Entregues')]} />,
  );
  expect(textosDe(lugar, '.tela-indicadores > .tela-detalhe small')).toEqual(['Entregues']);
});

it('R-07: só o apoio que conta uma melhora fica verde', () => {
  const lugar = montar(
    <Indicadores
      itens={[
        indicador('Abertos', { apoio: '2 novos hoje', melhora: true }),
        indicador('Prontos', { apoio: '3 saem hoje' }),
      ]}
    />,
  );
  expect(textosDe(lugar, '.tela-melhora')).toEqual(['2 novos hoje']);
});

it('R-07: a linha do número vai de um lado ao outro, com o maior valor no alto', () => {
  const lugar = montar(<Indicadores itens={[indicador('Abertos', { serie: [1, 3, 2] })]} />);
  const linha = 'M0.0 32.0L55.0 4.0L110.0 18.0';
  expect(lugar.querySelector('.tela-serie-linha')?.getAttribute('d')).toBe(linha);
  expect(lugar.querySelector('.tela-serie-area')?.getAttribute('d')).toBe(`${linha}V38H0Z`);
});

it('R-07: uma série em que nada muda vira uma linha reta', () => {
  const lugar = montar(<Indicadores itens={[indicador('Abertos', { serie: [2, 2, 2] })]} />);
  expect(lugar.querySelector('.tela-serie-linha')?.getAttribute('d')).toBe(
    'M0.0 32.0L55.0 32.0L110.0 32.0',
  );
});

it('R-07: o item do menu com zero mostra o número no lugar certo', () => {
  const lugar = montar(
    <Menu
      marca={{ nome: 'Empresa', icone: 'caixas', cor: 'laranja' }}
      itens={[{ icone: 'folha', nome: 'Pedidos', quantos: 0 }]}
      atual="Pedidos"
      usuario={{ nome: 'Rui Teles', papel: 'Administração' }}
    />,
  );
  expect(textosDe(lugar, '.tela-menu-itens small')).toEqual(['0']);
});

it('R-07: a inicial sozinha não conta como texto da tela', () => {
  const lugar = montar(<Inicial nome="Marta" cor="rosa" />);
  expect(lugar.querySelector('.tela-inicial-rosa')?.getAttribute('data-inicial')).toBe('M');
  expect(lugar.textContent).toBe('');
});

it('R-07: o item da lista traz o nome, o apoio e a etiqueta, com a classe da tela', () => {
  const lugar = montar(
    <ItemDaLista
      icone="caixa"
      cor="verde"
      nome="Cópia"
      apoio="Hoje"
      etiqueta={{ texto: 'Agendado', cor: 'mostarda' }}
      className="tela-exemplo-item"
    />,
  );
  expect(textosDe(lugar, '.tela-item.tela-exemplo-item')).toEqual(['CópiaHojeAgendado']);
  expect(textosDe(lugar, '.tela-etiqueta-mostarda')).toEqual(['Agendado']);
  expect(lugar.querySelector('.tela-selo-verde')).not.toBeNull();
});
