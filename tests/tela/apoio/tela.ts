// O test de todo teste de tela. A guarda roda sozinha e faz o teste falhar com violação da CSP,
// erro no console, erro da página, cookie, armazenamento ou requisição a outro domínio.
// https://playwright.dev/docs/test-fixtures#automatic-fixtures
import { test as base, expect } from '@playwright/test';

export { expect };

interface Guarda {
  /** Devolve o que a guarda viu desde a última chamada e recomeça a lista. */
  recolher: () => Promise<string[]>;
}

export const test = base.extend<{ guarda: Guarda }>({
  guarda: [
    async ({ context, baseURL }, usar) => {
      const site = new URL(baseURL ?? '').origin;
      const avisos: string[] = [];

      context.on('console', (mensagem) => {
        if (mensagem.type() === 'error') avisos.push(`console: ${mensagem.text()}`);
      });
      context.on('weberror', (erro) => avisos.push(`erro da página: ${erro.error().message}`));
      context.on('request', (pedido) => {
        const { origin, protocol } = new URL(pedido.url());
        if (/^(https?|wss?):$/.test(protocol) && origin !== site)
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
        // Uma volta em cada página: o que ela já avisou chega aqui antes da conferência.
        for (const pagina of context.pages())
          await pagina.evaluate(
            () => new Promise((pronto) => requestAnimationFrame(() => setTimeout(pronto, 0))),
          );
        const { cookies, origins } = await context.storageState();
        await context.clearCookies();
        return [
          ...avisos.splice(0),
          ...cookies.map(({ name }) => `cookie: ${name}`),
          ...origins.map(({ origin }) => `armazenamento: ${origin}`),
        ];
      };

      await usar({ recolher });
      expect(await recolher(), 'a guarda da tela não aceita nenhum destes avisos').toEqual([]);
    },
    { auto: true },
  ],
});
