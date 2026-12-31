// O test de todo teste de tela. A guarda roda sozinha e faz o teste falhar com violação da CSP,
// erro no console, erro da página, arquivo quebrado, cookie, armazenamento, requisição a outro
// domínio ou aparelho sem a tela dentro.
// https://playwright.dev/docs/test-fixtures#automatic-fixtures
//
// Captura de tela: no WebKit, o page.screenshot() do Playwright põe um <style> na página, e a
// guarda acusa style-src-elem. Não ignore style-src aqui. Deixe as capturas num describe só delas,
// com test.use({ bypassCSP: true }): os outros testes continuam com a CSP ligada.
//
// Tempo: a máquina do CI é lenta, e o teste não pode depender dela. Meça com o relógio da página
// parado (apoio/relogio.ts), leia na mesma tarefa do clique ou espere o estado, nunca uma espera fixa.
// Antes de parar o relógio, espere o arquivo do movimento chegar, se o teste depende dele.
// O estado que some sozinho também tem prazo: pare o que o tira, seja a animação, como em
// sob-medida.spec.ts, ou o temporizador, como em apoio/aviso.ts. Se não der para parar, anote na página
// que ele passou, como em depois.spec.ts.
// A exceção é provar que nada acontece: aí a espera é fixa, porque não há estado a esperar.
import { readFileSync } from 'node:fs';
import {
  test as base,
  expect,
  type BrowserContext,
  type Page,
  type Response,
} from '@playwright/test';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO, arquivoDaFoto } from '../../../src/fotos/medidas.mjs';

export { expect };

interface Guarda {
  /**
   * Devolve os avisos desde a última chamada e o que está armazenado agora. Cookie e
   * armazenamento continuam lá, e o aparelho vazio também: um teste que os cria de propósito
   * precisa apagar.
   */
  recolher: () => Promise<string[]>;
  /** Abre um endereço errado de propósito. Só o 404 desse documento deixa de ser um aviso. */
  abrir404: (
    page: Page,
    caminho: string,
    opcoes?: Parameters<Page['goto']>[1],
  ) => Promise<Response | null>;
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

/** R-07: uma tela que o React apagou não deixa erro no console. Só o aparelho vazio a denuncia. */
async function acharAparelhosVazios(context: BrowserContext): Promise<string[]> {
  const avisos: string[] = [];
  for (const pagina of context.pages()) {
    let vazios = 0;
    // Como em lerArmazenamento: uma navegação em curso troca o documento no meio da leitura.
    await expect(async () => {
      if (!pagina.isClosed()) vazios = await pagina.locator('.aparelho:empty').count();
    }).toPass({ timeout: 5_000 });
    if (vazios > 0)
      avisos.push(`aparelho sem tela: ${vazios} em ${new URL(pagina.url()).pathname}`);
  }
  return avisos;
}

/** O endereço sem a parte do #, que não vai ao servidor nem volta na resposta. */
const semSecao = (endereco: string) => endereco.replace(/#.*$/, '');

/** R-01: no computador da pessoa, o build lê o número de verdade, e uma falha o poria no log. */
export function recusarNumeroReal(html: string) {
  if (html.includes('https://wa.me/'))
    throw new Error(
      'o dist/ tem um número do WhatsApp: gere de novo com FOTOS=silhueta WHATSAPP= npm run build',
    );
}

/** R-01: idem, com as fotos. As silhuetas de public/ são as únicas que uma captura pode mostrar. */
export function recusarFotoReal(pastaDoSite: string) {
  const arquivos = [FOTO_DO_TOPO, FOTO_DE_FRENTE].flatMap((medidas) =>
    medidas.larguras.map((largura) => arquivoDaFoto(medidas, largura)),
  );
  const trocada = (arquivo: string) =>
    !readFileSync(`${pastaDoSite}/${arquivo}`).equals(readFileSync(`public/${arquivo}`));
  if (arquivos.some(trocada))
    throw new Error(
      'o dist/ tem uma foto de verdade: gere de novo com FOTOS=silhueta WHATSAPP= npm run build',
    );
}

interface Apoio {
  guarda: Guarda;
  /** A pessoa interage assim que a página carrega, e o movimento chega. Sem isso, a abertura parada. */
  interage: boolean;
  /** De onde a guarda lê o site gerado. Outra pasta, só para um teste provar que ela bloqueia. */
  pastaDoSite: string;
  /** Idem, a página que ela confere no lugar da que está na pasta. */
  htmlPronto: string | undefined;
}

interface ApoioDoProcesso {
  /** O WebKit já desenhou uma vez neste processo. */
  webkitAquecido: void;
}

export const test = base.extend<Apoio, ApoioDoProcesso>({
  // O primeiro WebKit que abre numa máquina pode passar segundos sem desenhar o site. Sem um quadro, nem
  // o requestAnimationFrame nem os observadores dele andam, e o primeiro teste de cada parte do CI
  // falhava (#135). O waitForFunction pede quadros de verdade até o observador avisar. Uma página em
  // branco não serve: o que demora é desenhar o site.
  webkitAquecido: [
    async ({ browser, browserName }, usar, { project }) => {
      if (browserName === 'webkit') {
        const page = await browser.newPage();
        await page.goto(project.use.baseURL ?? '');
        await page.evaluate(() => {
          new IntersectionObserver(() => (document.title = 'desenhou')).observe(document.body);
        });
        await page.waitForFunction(() => document.title === 'desenhou');
        await page.close();
      }
      await usar();
    },
    // O tempo dele não sai do limite do primeiro teste.
    { scope: 'worker', auto: true, timeout: 30_000 },
  ],
  pastaDoSite: ['dist', { option: true }],
  htmlPronto: [undefined, { option: true }],
  interage: [true, { option: true }],
  guarda: [
    async ({ context, interage, baseURL, javaScriptEnabled, pastaDoSite, htmlPronto }, usar) => {
      recusarNumeroReal(htmlPronto ?? readFileSync(`${pastaDoSite}/index.html`, 'utf8'));
      recusarFotoReal(pastaDoSite);
      const site = new URL(baseURL ?? '').origin;
      const avisos: string[] = [];
      const errados = new Set<string>();

      context.on('console', (mensagem) => {
        const esperado =
          errados.has(semSecao(mensagem.location().url)) && /status of 404/.test(mensagem.text());
        if (mensagem.type() === 'error' && !esperado) avisos.push(`console: ${mensagem.text()}`);
      });
      // O Firefox não escreve no console o arquivo que faltou: a resposta é o sinal comum aos três.
      context.on('response', (resposta) => {
        const esperado = errados.has(resposta.url()) && resposta.request().isNavigationRequest();
        if (resposta.status() >= 400 && !esperado)
          avisos.push(`quebrado: ${resposta.status()} em ${resposta.url()}`);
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
      if (interage)
        await context.addInitScript(() => {
          // O menor sinal que o src/movimento/depois.ts aceita: não rola nem aperta nada.
          addEventListener('load', () => dispatchEvent(new Event('scroll')));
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
        return [
          ...avisos.splice(0),
          ...cookies.map(({ name }) => `cookie: ${name}`),
          ...guardados,
          ...(await acharAparelhosVazios(context)),
        ];
      };

      const abrir404: Guarda['abrir404'] = async (page, caminho, opcoes) => {
        errados.add(semSecao(new URL(caminho, site).href));
        const resposta = await page.goto(caminho, opcoes);
        expect(resposta?.status()).toBe(404);
        return resposta;
      };

      await usar({ recolher, abrir404 });
      expect(await recolher(), 'a guarda da tela não aceita nenhum destes avisos').toEqual([]);
    },
    { auto: true },
  ],
});
