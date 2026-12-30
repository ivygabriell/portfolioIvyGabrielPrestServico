// @vitest-environment jsdom
// O arquivo do movimento que chega depois da abertura (R-21): quando ele é pedido, quem ele liga e o
// que acontece se não chega. O arquivo aqui é outro; o de verdade está em abertura.test.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

type Depois = typeof import('./depois');

let depois: Depois;
let pedidos: number;

/** Importa o módulo de novo, como numa página que acabou de abrir. */
async function abrirPagina(arquivo: () => object) {
  vi.resetModules();
  pedidos = 0;
  vi.doMock('../secoes/movimentos', () => {
    pedidos += 1;
    return arquivo();
  });
  depois = await import('./depois');
}
const interagir = (nome = 'scroll') => dispatchEvent(new Event(nome));
/** Tempo para o arquivo chegar, se alguém o pediu. */
const esperar = () => new Promise((pronto) => setTimeout(pronto, 30));

beforeEach(() => abrirPagina(() => ({ ligarIa: () => 'ligou' })));
afterEach(() => {
  vi.doUnmock('../secoes/movimentos');
  vi.unstubAllGlobals();
});

it('R-21: enquanto a pessoa não faz nada, o arquivo não é pedido', async () => {
  depois.quandoChegar(() => {});
  await esperar();
  expect(pedidos).toBe(0);
});

it.each(['scroll', 'pointermove', 'pointerdown', 'keydown'])(
  'R-21: a primeira interação pede o arquivo: %s',
  async (nome) => {
    void depois.pedirMovimento();
    interagir(nome);
    await vi.waitFor(() => expect(pedidos).toBe(1));
  },
);

it('R-21: a página que já abre rolada pede o arquivo na hora', async () => {
  vi.stubGlobal('scrollY', 900);
  void depois.pedirMovimento();
  await vi.waitFor(() => expect(pedidos).toBe(1));
});

it('R-21: o arquivo chega uma vez e liga todas as seções, também a que monta depois', async () => {
  const ligadas: string[] = [];
  depois.quandoChegar(() => void ligadas.push('primeira'));
  depois.quandoChegar(() => void ligadas.push('segunda'));
  interagir();
  await depois.pedirMovimento();
  depois.quandoChegar(() => void ligadas.push('terceira'));
  interagir();
  await vi.waitFor(() => expect(ligadas).toEqual(['primeira', 'segunda', 'terceira']));
  expect(pedidos).toBe(1);
});

it('R-21: a seção que saiu antes de o arquivo chegar não liga', async () => {
  let ligou = false;
  const desligar = depois.quandoChegar(() => {
    ligou = true;
  });
  desligar();
  interagir();
  await depois.pedirMovimento();
  await esperar();
  expect(ligou).toBe(false);
});

it('R-21: a seção que sai depois de ligar é desligada', async () => {
  let ligada = false;
  const desligar = depois.quandoChegar(() => {
    ligada = true;
    return () => {
      ligada = false;
    };
  });
  interagir();
  await vi.waitFor(() => expect(ligada).toBe(true));
  desligar();
  expect(ligada).toBe(false);
});

it('R-14: se o arquivo não chega, nada liga, e a página segue sem erro', async () => {
  await abrirPagina(() => {
    throw new Error('sem rede');
  });
  let ligou = false;
  depois.quandoChegar(() => {
    ligou = true;
  });
  interagir();
  await expect(depois.pedirMovimento()).resolves.toBeUndefined();
  await esperar();
  expect(ligou).toBe(false);
});
