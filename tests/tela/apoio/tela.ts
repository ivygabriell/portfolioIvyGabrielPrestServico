// O test de todo teste de tela. A guarda roda sozinha e faz o teste falhar com violação da CSP,
// erro no console, erro da página, cookie, armazenamento ou requisição a outro domínio.
// https://playwright.dev/docs/test-fixtures#automatic-fixtures
//
// Captura de tela: no WebKit, o page.screenshot() do Playwright põe um <style> na página, e a
// guarda acusa style-src-elem. Não ignore style-src aqui. Deixe as capturas num describe só delas,
// com test.use({ bypassCSP: true }): os outros testes continuam com a CSP ligada.
import { test as base, expect, type BrowserContext } from '@playwright/test';

export { expect };

interface Guarda {
  /**
   * Devolve os avisos desde a última chamada e o que está armazenado agora. Cookie e
   * armazenamento continuam lá: um teste que os cria de propósito precisa apagar.
   */
  recolher: () => Promise<string[]>;
}

/** localStorage e IndexedDB de todo o contexto; sessionStorage e Cache Storage das páginas abertas. */
async function lerArmazenamento(context: BrowserContext): Promise<string[]> {
  const { origins } = await context.storageState({ indexedDB: true });
  const guardados = origins.map(({ origin }) => `localStorage ou IndexedDB: ${origin}`);
  for (const pagina of context.pages()) {
    let daPagina: string[] = [];
    // Uma navegação em curso troca o documento no meio da leitura: lê de novo no próximo.
    await expect(async () => {
      if (pagina.isClosed()) return;
      daPagina = await pagina.evaluate(async () => {
        // about:blank não tem armazenamento, e o Cache Storage só existe em endereço seguro.
        if (origin === 'null') return [];
        const caches = 'caches' in window ? await window.caches.keys() : [];
        return [
          ...Object.keys(sessionStorage).map((chave) => `sessionStorage: ${chave}`),
          ...caches.map((nome) => `Cache Storage: ${nome}`),
        ];
      });
    }).toPass({ timeout: 5_000 });
    guardados.push(...daPagina);
  }
  return guardados;
}

export const test = base.extend<{ guarda: Guarda }>({
  guarda: [
    async ({ context, baseURL, javaScriptEnabled }, usar) => {
      const site = new URL(baseURL ?? '').origin;
      const avisos: string[] = [];

      context.on('console', (mensagem) => {
        if (mensagem.type() === 'error') avisos.push(`console: ${mensagem.text()}`);
      });
      context.on('weberror', (erro) => avisos.push(`erro da página: ${erro.error().message}`));
      context.on('request', (pedido) => {
        const { origin, protocol } = new URL(pedido.url());
        if (/^https?:$/.test(protocol) && origin !== site)
          avisos.push(`outro domínio: ${pedido.url()}`);
      });
      // Nem todo motor escreve a violação no console: o evento é o sinal comum aos três.
      // https://developer.mozilla.org/docs/Web/API/SecurityPolicyViolationEvent
      await context.exposeFunction('avisarViolacao', (texto: string) => {
        avisos.push(`CSP: ${texto}`);
      });
      await context.addInitScript(() => {
        addEventListener('securitypolicyviolation', (evento) => {
          const { avisarViolacao } = window as unknown as {
            avisarViolacao: (texto: string) => void;
          };
          avisarViolacao(`${evento.effectiveDirective} bloqueou ${evento.blockedURI}`);
        });
      });

      const recolher = async () => {
        // A espera é no Node: dentro da página, ela trava sem JavaScript ou com o relógio parado.
        // Os avisos saem na hora do erro, e a página já carregou: falta só o que ela agendou
        // para logo depois, como a hidratação do React, e a viagem até aqui.
        await new Promise((pronto) => setTimeout(pronto, 50));
        const cookies = await context.cookies();
        // Sem JavaScript, a página só guarda cookie, e no Firefox a leitura do resto não termina.
        const guardados = javaScriptEnabled ? await lerArmazenamento(context) : [];
        return [...avisos.splice(0), ...cookies.map(({ name }) => `cookie: ${name}`), ...guardados];
      };

      await usar({ recolher });
      expect(await recolher(), 'a guarda da tela não aceita nenhum destes avisos').toEqual([]);
    },
    { auto: true },
  ],
});
