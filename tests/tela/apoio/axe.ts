import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { contrastesRuins } from './contraste';
import { esperarReact } from './react';
import { pararOTopo } from './topo';

/**
 * Espera cada animação e transição em curso acabar. A que se repete sem fim não conta, nem a de uma
 * tela que o navegador pulou, por content-visibility: no WebKit, o fim dela nunca é avisado. A tela
 * pode ser pulada no meio da espera, e por isso a conferência é a cada quadro.
 */
const esperarMovimento = (page: Page) =>
  page.evaluate(async () => {
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    const pulada = ({ effect }: Animation) =>
      effect instanceof KeyframeEffect &&
      effect.target?.checkVisibility({ contentVisibilityAuto: true }) === false;
    const comFim = document
      .getAnimations()
      .filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity);
    const emCurso = new Set(comFim);
    // A cancelada no meio também acabou.
    for (const animacao of comFim)
      void Promise.allSettled([animacao.finished]).then(() => emCurso.delete(animacao));
    while ([...emCurso].some((animacao) => !pulada(animacao))) await quadro();
  });

/**
 * Mostra a página inteira ao navegador, de meia em meia tela, e volta para onde estava. Os títulos e
 * os blocos abaixo da dobra esperam transparentes até chegarem à tela, e o axe pula o que não se vê.
 */
const percorrer = (page: Page) =>
  page.evaluate(async () => {
    // Dois quadros: o observador da tela avisa no fim de cada um.
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    const inicio = scrollY;
    const fim = document.documentElement.scrollHeight;
    const passos = Array.from({ length: Math.ceil(fim / innerHeight) * 2 }, (_, i) => i / 2);
    for (const y of [...passos.map((passo) => passo * innerHeight), inicio]) {
      scrollTo({ top: y, behavior: 'instant' });
      await quadro();
      await quadro();
    }
  });

/**
 * O que ainda não chegou ao desenho final: espera entrar na tela, tem o texto coberto pelas letras ou
 * é uma cena em curso. Das marcas de cena, só o "encaixou" fica depois do fim. Uma marca nova conta
 * como em curso: se ela também ficar, o axe falha com o nome da cena, e ela entra aqui.
 */
const INACABADOS =
  '[data-espera], [data-separado], [data-placa], [data-cena]:not([data-cena="encaixou"])';

/** Uma cena dura até 5 s. Quem não muda em mais que isso está preso. */
const PRAZO_DA_CENA = 6000;

/**
 * O prazo de todas juntas. Várias presas, ou uma que troca de marca sem parar, gastariam os 30 s do
 * teste, e ele falharia pelo tempo, sem dizer qual.
 */
const PRAZO_DE_TODAS = 10_000;

/**
 * Para em cada cena que a passagem não começou, porque ela só começa com a rolagem calma, e espera a
 * marca mudar. Ao sair da tela, a cena vai direto ao fim, menos a que é uma animação do estilo, como
 * a de Sob medida: essa é adiantada até o fim. Uma cena pode pôr outra parte à espera, como o título
 * da placa: por isso, repete até não sobrar nada além do que está preso.
 */
const levarCenasAoFim = (page: Page) =>
  page.evaluate(
    async ({ inacabados, prazo, prazoDeTodas }) => {
      const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
      const marcas = (parte: HTMLElement) => JSON.stringify(parte.dataset);
      const inicio = scrollY;
      const fim = performance.now() + prazoDeTodas;
      const presas = new Set<HTMLElement>();
      const achar = () =>
        [...document.querySelectorAll<HTMLElement>(inacabados)].filter(
          (parte) => !presas.has(parte),
        );
      for (let partes = achar(); partes.length > 0 && performance.now() < fim; partes = achar()) {
        for (const parte of partes) {
          // A anterior pode ter mostrado esta também, como numa lista.
          if (!parte.matches(inacabados)) continue;
          const antes = marcas(parte);
          const limite = Math.min(fim, performance.now() + prazo);
          parte.scrollIntoView({ block: 'center', behavior: 'instant' });
          // Só a da própria cena, e nunca a que se repete sem fim, que não tem aonde chegar.
          for (const animacao of parte.matches('[data-cena]') ? parte.getAnimations() : [])
            if (animacao.effect?.getComputedTiming().endTime !== Infinity) animacao.finish();
          while (marcas(parte) === antes && performance.now() < limite) await quadro();
          if (marcas(parte) === antes) presas.add(parte);
        }
        scrollTo({ top: inicio, behavior: 'instant' });
        await quadro();
        await quadro();
      }
    },
    {
      inacabados: INACABADOS,
      prazo: PRAZO_DA_CENA,
      prazoDeTodas: PRAZO_DE_TODAS,
    },
  );

/** O que continua sem chegar ao desenho final, com o começo do HTML, que diz o nome. */
const presos = (page: Page) =>
  page
    .locator(INACABADOS)
    .evaluateAll((partes) => partes.map(({ outerHTML }) => outerHTML.slice(0, 80)));

/** O texto que o axe deixa fora do contraste sem dizer. À vista, ele é lido como os outros. */
const PULADOS = ['[aria-disabled="true"]', '[aria-disabled="true"] *'];

/**
 * Só o Chromium confere o que o axe não decide. No WebKit, a captura viola a CSP do site. O Firefox só
 * roda no CI, e o tempo da conta nele não foi medido. As cores vêm do mesmo CSS, e em 2026-12-30 o
 * Chromium e o WebKit deram o mesmo contraste. O risco: uma cor que só um motor desenha diferente não é
 * vista. Um teste sem a CSP pede a conta em qualquer um.
 *
 * Em nenhum deles se mede o texto de um pseudo-elemento, nem as cores do foco e do ponteiro em cima.
 */
const noChromium = (page: Page) => page.context().browser()?.browserType().name() === 'chromium';

/**
 * As regras que a página quebra, nas da WCAG 2.2 AA, e cada texto com contraste ruim onde o axe não
 * decide. Antes, faz tudo entrar, leva cada cena até o
 * fim e espera o movimento parar: um texto que ainda está aparecendo é transparente, e o axe o
 * acusaria de falta de contraste. Falha se sobrar algo escondido, que o axe pularia sem avisar.
 */
export async function violacoesDoAxe(
  page: Page,
  { pelaImagem = noChromium(page) } = {},
): Promise<string[]> {
  // Antes de o React ligar a página, nada espera: a passagem não acharia o que mostrar.
  await esperarReact(page);
  await pararOTopo(page);
  // O ponteiro parado num botão o faria girar de novo quando a página rola por baixo dele, às vezes
  // só depois da espera. No canto não há nada que se mova.
  await page.mouse.move(0, 0);
  await percorrer(page);
  await levarCenasAoFim(page);
  await esperarMovimento(page);
  const { violations, incomplete } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const semDecisao = incomplete
    .filter(({ id }) => id === 'color-contrast')
    .flatMap(({ nodes }) => nodes.map(({ target }) => target.join(' ')));
  const ruins = pelaImagem ? await contrastesRuins(page, { semDecisao, pulados: PULADOS }) : [];
  // Depois da medida: o que se escondeu no meio dela também aparece aqui.
  expect(await presos(page), 'o axe não mediu o que continua escondido ou em movimento').toEqual(
    [],
  );
  return [...violations.map(({ id, help }) => `${id}: ${help}`), ...ruins];
}
