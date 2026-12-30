// Grava a demonstração do README: a chegada, a troca de serviço no topo e uma frase de Serviços. É o
// site de verdade, com o movimento ligado. Precisa do ffmpeg no computador.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gravarPng, gravarSemAlarme } from './imagem.mjs';

const JANELA = { width: 1280, height: 720 };
const GIF = { largura: 960, quadros: 12, cores: 128 };
/** Sem captura há mais tempo que isto, o quadro anterior não fica parado na tela. */
const PAUSA_MAXIMA = 0.5;

/** O ponteiro, que a captura não mostra. Fora do <body>, para o React não o encontrar. */
function porPonteiro() {
  const ponteiro = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ponteiro.setAttribute('viewBox', '0 0 24 24');
  ponteiro.style.cssText =
    'position:fixed;left:0;top:0;width:40px;height:40px;z-index:999;pointer-events:none';
  ponteiro.innerHTML =
    '<path d="M5 3l14 8.2-6.3 1.4L9.4 19z" fill="#1b1613" stroke="#fff" stroke-width="1.6"/>';
  document.documentElement.append(ponteiro);
  addEventListener(
    'pointermove',
    ({ clientX, clientY }) => {
      ponteiro.style.transform = `translate(${clientX - 8}px, ${clientY - 5}px)`;
    },
    { capture: true },
  );
}

/** Leva o ponteiro até o meio do elemento, à vista, e clica. */
async function clicar(pagina, alvo) {
  const { x, y, width, height } = await alvo.boundingBox();
  await pagina.mouse.move(x + width / 2, y + height / 2, { steps: 24 });
  await pagina.waitForTimeout(250);
  await pagina.mouse.click(x + width / 2, y + height / 2);
}

/** Rola até a seção aos poucos, como quem usa a roda do mouse. */
async function rolarAte(pagina, seletor) {
  const distancia = await pagina
    .locator(seletor)
    .evaluate((secao) => secao.getBoundingClientRect().top);
  const voltas = 24;
  for (let volta = 0; volta < voltas; volta += 1) {
    await pagina.mouse.wheel(0, distancia / voltas);
    await pagina.waitForTimeout(30);
  }
}

async function encenar(pagina) {
  await pagina.mouse.move(640, 640, { steps: 8 });
  // Sem a abertura, o topo já está livre; com ela, o clique esperaria o fim.
  await pagina.waitForFunction(() => !('abertura' in document.documentElement.dataset));
  await pagina.waitForTimeout(900);
  const opcoes = pagina.locator('[data-som="servico"]');
  await clicar(pagina, opcoes.nth(1));
  await pagina.waitForTimeout(1300);
  await clicar(pagina, opcoes.nth(4));
  await pagina.waitForTimeout(1300);
  await rolarAte(pagina, '#servicos');
  await pagina.waitForTimeout(900);
  await clicar(pagina, pagina.locator('[data-som="frase"]').nth(1));
  await pagina.waitForTimeout(2200);
}

/** @returns O quadro parado, para o PDF e para quem não vê a animação, é o último. */
export async function gravarDemonstracao(navegador, endereco, destino) {
  const pasta = mkdtempSync(join(tmpdir(), 'demonstracao-'));
  const pagina = await navegador.newPage({ viewport: JANELA, colorScheme: 'light' });
  const quadros = [];
  let gravando = true;
  const capturar = async () => {
    while (gravando) {
      const nome = `${String(quadros.length).padStart(4, '0')}.jpg`;
      await pagina.screenshot({ path: join(pasta, nome), type: 'jpeg', quality: 95 });
      quadros.push({ nome, hora: performance.now() });
    }
  };
  try {
    // Desde o primeiro quadro, para a abertura entrar. O ponteiro espera o React assumir a página.
    await pagina.goto(endereco, { waitUntil: 'commit' });
    const captura = capturar();
    await pagina.waitForLoadState();
    await pagina.evaluate(porPonteiro);
    await encenar(pagina).finally(() => {
      gravando = false;
    });
    await captura;

    const lista = quadros.map(({ nome, hora }, i) => {
      const duracao = Math.min(
        ((quadros[i + 1]?.hora ?? hora + 1500) - hora) / 1000,
        i + 1 < quadros.length ? PAUSA_MAXIMA : 1.5,
      );
      return `file '${nome}'\nduration ${duracao.toFixed(3)}`;
    });
    // O ffmpeg ignora a duração do último item: ele entra duas vezes.
    writeFileSync(join(pasta, 'lista.txt'), [...lista, `file '${quadros.at(-1).nome}'`].join('\n'));
    const { largura, quadros: porSegundo, cores } = GIF;
    const tentativas = Array.from({ length: 16 }, (_, i) => cores - i);
    await gravarSemAlarme(join(destino, 'demonstracao.gif'), tentativas, (maximo) =>
      execFileSync(
        'ffmpeg',
        [
          ...['-v', 'error', '-f', 'concat', '-i', join(pasta, 'lista.txt'), '-filter_complex'],
          `fps=${porSegundo},scale=${largura}:-1:flags=lanczos,split[a][b];` +
            `[a]palettegen=max_colors=${maximo}:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`,
          ...['-f', 'gif', 'pipe:1'],
        ],
        { maxBuffer: Infinity },
      ),
    );
    await gravarPng(join(destino, 'demonstracao-poster.png'), await pagina.screenshot());
    console.log(`demonstracao.gif (${quadros.length} quadros) e demonstracao-poster.png`);
  } finally {
    await pagina.close();
    rmSync(pasta, { recursive: true, force: true });
  }
}
