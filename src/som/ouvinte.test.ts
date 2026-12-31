// @vitest-environment jsdom
// Qual som cada clique pede (R-22), com um tocador de mentira que só anota.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TROCA_DE_TEMA } from '../layout/tema';
import { ouvirPagina } from './ouvinte';

let pedidos: string[];
let acordadas: number;
let conferidas: number;
let gestos: number;
let parar: () => void;
/** A preferência de tema do aparelho. */
let aparelho: EventTarget;

beforeEach(() => {
  aparelho = new EventTarget();
  vi.stubGlobal('matchMedia', () => aparelho);
  pedidos = [];
  acordadas = 0;
  conferidas = 0;
  gestos = 0;
  parar = ouvirPagina({
    acordar(gesto = 'libera') {
      gestos += 1;
      if (gesto === 'libera') acordadas += 1;
    },
    conferirAba: () => (conferidas += 1),
    tocar: (som, posicao = 0) => pedidos.push(posicao === 0 ? som : `${som} ${posicao}`),
  });
});
afterEach(() => {
  parar();
  delete document.documentElement.dataset.tema;
});

const pagina = (html: string) => (document.body.innerHTML = html);
const clicar = (seletor: string) => document.querySelector<HTMLElement>(seletor)?.click();
const botoes = (som: string, quantos: number) =>
  Array.from({ length: quantos }, (_, i) => `<button id="${som}${i}" data-som="${som}"></button>`);

it('R-22: um link ou um botão sem marca faz o toque curto', () => {
  pagina('<a id="link" href="#x">a</a><button id="botao">b</button>');
  clicar('#link');
  clicar('#botao');
  expect(pedidos).toEqual(['passo', 'passo']);
});

it('R-22: clicar no que não responde é mudo', () => {
  pagina('<p>texto</p>');
  clicar('p');
  expect(pedidos).toEqual([]);
});

it('R-22: o clique no desenho de dentro vale para o botão marcado', () => {
  pagina('<button data-som="trabalho"><span><b>nome</b></span></button>');
  clicar('b');
  expect(pedidos).toEqual(['trabalho']);
});

it('R-22: a nota muda com a posição entre os que têm o mesmo nome, na ordem do HTML', () => {
  pagina(`<div>${botoes('servico', 2).join('')}</div>${botoes('aba', 1)}<p>
    <button id="terceiro" data-som="servico"></button></p>`);
  clicar('#servico1');
  clicar('#terceiro');
  clicar('#aba0');
  expect(pedidos).toEqual(['servico 1', 'servico 2', 'aba']);
});

it.each(['aria-pressed', 'aria-expanded'])(
  'R-22: o marcado que já está com %s faz o toque curto',
  (atributo) => {
    pagina(`<button data-som="frase" ${atributo}="true"></button>`);
    clicar('button');
    expect(pedidos).toEqual(['passo']);
  },
);

it('R-22: a pergunta aberta, com aria-disabled, também faz o toque curto', () => {
  pagina('<button data-som="duvida" aria-expanded="true" aria-disabled="true"></button>');
  clicar('button');
  expect(pedidos).toEqual(['passo']);
});

it('R-22: vale o estado do momento do clique, e não o que o clique deixa', () => {
  pagina('<button data-som="duvida" aria-expanded="false"></button>');
  const botao = document.querySelector('button');
  botao?.addEventListener('click', () => botao.setAttribute('aria-expanded', 'true'));
  clicar('button');
  expect(pedidos).toEqual(['duvida']);
});

it('R-22: um nome que não existe faz o toque curto', () => {
  pagina('<button data-som="toString"></button>');
  clicar('button');
  expect(pedidos).toEqual(['passo']);
});

it('R-22: o clique que a página cancela ou não deixa subir também tem som', () => {
  pagina('<a href="#x">a</a>');
  document.querySelector('a')?.addEventListener('click', (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
  });
  clicar('a');
  expect(pedidos).toEqual(['passo']);
});

it('R-22: o botão que faz o próprio som não ganha outro', () => {
  pagina('<button data-som="proprio" aria-pressed="true"></button>');
  clicar('button');
  expect(pedidos).toEqual([]);
});

it('R-22: o tema faz o som do lado para que foi', () => {
  document.documentElement.dataset.tema = 'escuro';
  dispatchEvent(new Event(TROCA_DE_TEMA));
  document.documentElement.dataset.tema = 'claro';
  dispatchEvent(new Event(TROCA_DE_TEMA));
  expect(pedidos).toEqual(['escuro', 'claro']);
});

it('R-22: o aparelho que troca o tema sozinho não faz som', () => {
  aparelho.dispatchEvent(new Event('change'));
  expect(pedidos).toEqual([]);
});

const MENU =
  '<button id="menu" data-som="menu" popovertarget="lista"></button><ul id="lista" popover><a href="#x"></a></ul><p>fora</p><button id="fora"></button>';
/** O jsdom não tem popover: diz aqui se a lista está aberta. */
function comMenu(aberto: boolean) {
  pagina(MENU);
  const lista = document.querySelector('ul');
  const original = lista?.matches.bind(lista);
  Object.assign(lista ?? {}, {
    matches: (seletor: string) =>
      seletor === ':popover-open' ? aberto : (original?.(seletor) ?? false),
  });
}
const fechou = () =>
  document
    .querySelector('ul')
    ?.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'closed' }));
const descer = (seletor: string, pointerType = 'mouse') =>
  document
    .querySelector(seletor)
    ?.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true }), { pointerType }));

it('R-22: o botão do menu abre com um som e fecha com outro, um para cada clique', () => {
  comMenu(false);
  clicar('#menu');
  comMenu(true);
  descer('#menu');
  clicar('#menu');
  fechou();
  expect(pedidos).toEqual(['abre', 'fecha']);
});

it('R-22: escolher um item fecha o menu, e o som é só o do item', () => {
  comMenu(true);
  descer('#lista a');
  clicar('#lista a');
  fechou();
  expect(pedidos).toEqual(['passo']);
});

it('R-22: o toque no vazio que fecha o menu faz o som de fechar', () => {
  comMenu(true);
  descer('p');
  fechou();
  clicar('p');
  expect(pedidos).toEqual(['fecha']);
});

it('R-22: o toque noutro botão que fecha o menu faz só o som dele, em qualquer ordem', () => {
  comMenu(true);
  descer('#fora');
  fechou();
  clicar('#fora');
  expect(pedidos).toEqual(['passo']);
});

it('R-14, R-22: o item acionado pelo leitor de tela, sem ponteiro, faz só o som dele', () => {
  comMenu(true);
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  clicar('#lista a');
  fechou();
  expect(pedidos).toEqual(['passo']);
});

it('R-22: o Esc que fecha o menu faz o som de fechar', () => {
  comMenu(true);
  clicar('#menu');
  pedidos = [];
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  fechou();
  expect(pedidos).toEqual(['fecha']);
});

it('R-22: rolar e passar o mouse não pedem som nem acordam o áudio', () => {
  pagina('<a href="#x">a</a>');
  const link = document.querySelector('a');
  for (const nome of ['scroll', 'wheel', 'pointermove', 'pointerover', 'mouseover', 'touchmove'])
    link?.dispatchEvent(new Event(nome, { bubbles: true }));
  expect(pedidos).toEqual([]);
  expect(acordadas).toBe(0);
});

it('R-22: o gesto acorda o áudio antes do clique, e a troca de aba é avisada', () => {
  pagina('<a href="#x">a</a>');
  descer('a');
  expect(acordadas).toBe(1);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(conferidas).toBe(1);
});

it('R-22: o dedo que encosta só avisa que o gesto começou: não é ele que libera o áudio', () => {
  pagina('<a href="#x">a</a>');
  descer('a', 'touch');
  expect(gestos).toBe(1);
  expect(acordadas).toBe(0);
});

it('R-22: uma tecla acorda o áudio, e o Esc não, porque ele não o libera', () => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(acordadas).toBe(0);
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  expect(acordadas).toBe(1);
  expect(gestos).toBe(2);
});

it('R-22: o fim do toque acorda o áudio: é ele que o libera no celular', () => {
  pagina('<a href="#x">a</a>');
  document.querySelector('a')?.dispatchEvent(new Event('touchend', { bubbles: true }));
  expect(acordadas).toBe(1);
});

it('R-22: depois de parar, a página fica muda', () => {
  pagina('<a href="#x">a</a>');
  parar();
  clicar('a');
  expect(pedidos).toEqual([]);
});

it('R-22: o exemplo do LEIA.md faz os sons que ele promete', () => {
  const [, exemplo = ''] =
    /```html\n([\s\S]+?)```/.exec(readFileSync('src/som/LEIA.md', 'utf8')) ?? [];
  pagina(exemplo);
  for (const botao of document.querySelectorAll('button')) botao.click();
  expect(pedidos).toEqual(['etapa', 'passo', 'etapa 2', 'passo']);
});
