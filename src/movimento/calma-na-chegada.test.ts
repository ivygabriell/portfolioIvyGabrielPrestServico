// @vitest-environment jsdom
// A cena calma ligada quando o arquivo do movimento chega, talvez no meio da rolagem que o pediu (R-21).
// É um arquivo só dele: o movimento chega uma vez por página.
import { expect, it, vi } from 'vitest';
import { quandoChegar } from './depois';
import { interagir } from './interagir';

it('R-21: quem passa direto enquanto o arquivo chega não gasta a cena, e quem fica a vê começar', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  const avisos: ((entradas: object[]) => void)[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(aoMudar: (entradas: object[]) => void) {
        avisos.push(aoMudar);
      }
      observe() {}
      disconnect() {}
    },
  );
  const comecaram: string[] = [];
  for (const nome of ['passou', 'ficou']) {
    const cena = document.createElement('div');
    cena.getBoundingClientRect = () => new DOMRect(0, 0, 300, 400);
    quandoChegar(({ quandoCalma }) => quandoCalma(cena, () => comecaram.push(nome)));
  }
  await interagir();
  // As duas estão à vista quando ligam. A rolagem que pediu o arquivo ninguém viu.
  const [passou, ficou] = avisos;
  passou?.([{ isIntersecting: true }]);
  ficou?.([{ isIntersecting: true }]);
  vi.advanceTimersByTime(50);
  passou?.([{ isIntersecting: false }]);
  expect(comecaram).toEqual([]);
  vi.advanceTimersByTime(200);
  expect(comecaram).toEqual(['ficou']);
});
