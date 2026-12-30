// Prende o desenho de "Como funciona" à rolagem (R-09). Só liga onde o movimento é permitido e o
// desenho cabe; nos outros casos, a seção fica como saiu do build, com as quatro etapas prontas.
import { animarBots } from '../../movimento/bots';
import { cameraEm, enquadrar, linhaNaRolagem } from './linha';
import { estaDentro, segurarPagina, voltarAoComeco } from './pagina';

const PERMITIDO = '(prefers-reduced-motion: no-preference)';

/**
 * Avisa quando a seção pode passar a rolar, ou deve voltar às etapas prontas. A janela é um elemento
 * da altura da tela com a barra do navegador à vista: a barra que some no meio da rolagem não conta.
 */
export function acompanharPermissao(
  janela: Element,
  avisar: (pode: boolean) => void,
  signal: AbortSignal,
) {
  const permitido = matchMedia(PERMITIDO);
  // O WebKit às vezes roda o script antes de o CSS chegar, e a janela ainda não tem altura. Decidir aí
  // tiraria a altura reservada, e a pessoa perderia o lugar: espera a página carregar.
  const conferir = () => {
    if (janela.clientHeight > 0) avisar(permitido.matches);
  };
  const tamanho = () => `${innerWidth} ${janela.clientHeight}`;
  let ultimo = tamanho();
  conferir();
  permitido.addEventListener('change', conferir, { signal });
  // A janela que cresceu pode voltar a ter espaço.
  const mudou = () => {
    if (tamanho() === ultimo) return;
    ultimo = tamanho();
    conferir();
  };
  addEventListener('resize', mudou, { signal });
  addEventListener('load', mudou, { signal });
}

const achar = (dentro: Element, seletor: string) => {
  const parte = dentro.querySelector<HTMLElement>(seletor);
  if (!parte) throw new Error(`a seção não tem ${seletor}`);
  return parte;
};

/**
 * Liga a linha à rolagem. Chame com o bot e a linha inteira já na página, antes de ela ser pintada.
 * Devolve o desligar ou, se o desenho não cabe nesta tela, nada. Se deixar de caber depois, avisa.
 */
export function prenderNaRolagem(secao: HTMLElement, naoCabeMais: () => void) {
  const palco = achar(secao, '.como-palco');
  const camera = achar(secao, '.como-camera');
  const cabeca = achar(secao, '.secao-cabeca');
  const janela = achar(secao, '.como-janela');
  const pronto = achar(secao, '.como-pronto');
  const bot = achar(secao, '.bot');
  const itens = [...secao.querySelectorAll('li')];
  const linhas = [...secao.querySelectorAll<SVGPathElement>('.como-linha')];
  const titulo = achar(cabeca, 'h2');

  /** Mede a tela, põe o desenho no lugar e devolve onde ele ficou. */
  function posicionar() {
    const medidas = {
      largura: palco.clientWidth,
      altura: palco.clientHeight,
      visivel: janela.clientHeight,
      lado: parseFloat(getComputedStyle(cabeca).paddingLeft),
      titulo: titulo.offsetTop + titulo.offsetHeight,
      pronto: pronto.offsetHeight,
      bot: bot.offsetWidth,
    };
    // A largura dos textos segue a escala, e a altura deles muda a escala: acerta em três voltas.
    let novo = enquadrar({ ...medidas, textos: 0 });
    for (let volta = 0; volta < 3; volta += 1) {
      palco.style.setProperty('--k', novo.escala.toFixed(4));
      const textos = Math.max(...itens.map((item) => item.offsetHeight));
      novo = enquadrar({ ...medidas, textos });
    }
    palco.style.setProperty('--k', novo.escala.toFixed(4));
    palco.style.setProperty('--chao', `${novo.chao.toFixed(1)}px`);
    return { ...novo, largura: medidas.largura, altura: medidas.altura };
  }

  const estavaDentro = estaDentro(secao);
  const { height: alturaAntes } = secao.getBoundingClientRect();
  const repor = segurarPagina(secao);
  secao.toggleAttribute('data-decidida', true);
  secao.toggleAttribute('data-rolando', true);
  let quadro = posicionar();
  if (!quadro.cabe) {
    secao.toggleAttribute('data-rolando', false);
    // A altura que o CSS tinha reservado sobrou.
    const encolheu = secao.getBoundingClientRect().height < alturaAntes;
    if (encolheu && estavaDentro) voltarAoComeco(secao);
    else repor();
    return undefined;
  }
  repor();

  /** A janela mudou, e o desenho ainda é o da janela antiga. */
  const mudouDeTamanho = () =>
    palco.clientWidth !== quadro.largura || palco.clientHeight !== quadro.altura;
  let dentro = false;
  let ultimoTopo: number | undefined;
  function desenhar() {
    if (mudouDeTamanho()) return;
    const { top, height } = secao.getBoundingClientRect();
    if (top === ultimoTopo) return;
    ultimoTopo = top;
    dentro = estaDentro(secao);
    const { altura } = quadro;
    const linha = linhaNaRolagem({ topo: top, altura, percurso: height - altura });
    camera.style.setProperty('--camera', `${cameraEm(quadro.camera, linha.avanco).toFixed(1)}px`);
    bot.style.setProperty('--x', `${(linha.bot.x * quadro.escala).toFixed(1)}px`);
    bot.style.setProperty('--y', `${((linha.bot.y - 600) * quadro.escala).toFixed(1)}px`);
    palco.dataset.etapa = String(linha.etapa);
    linhas.forEach((traco, i) => {
      const feito = linha.desenhado[i] ?? 0;
      // Um pouco além do vão: o traço vazio, de ponta redonda, viraria um ponto.
      traco.style.setProperty('--falta', feito === 0 ? '1.01' : (1 - feito).toFixed(4));
    });
    itens.forEach((item, i) => {
      item.toggleAttribute('data-acesa', i < linha.textos);
      item.toggleAttribute('data-cheia', i < linha.figuras);
    });
  }

  function refazer() {
    // No papel a seção é a parada, e a medida dela não serve para a tela.
    if (matchMedia('print').matches) return;
    const novo = posicionar();
    if (!novo.cabe) return naoCabeMais();
    quadro = novo;
    ultimoTopo = undefined;
    desenhar();
  }
  desenhar();

  const animacao = animarBots(palco, {
    // Ele olha para trás e para cima, para o que acabou de desenhar.
    olha: () => {
      const { left, top } = bot.getBoundingClientRect();
      return { x: left - 160, y: top - 40 };
    },
    movimento: {
      avancar() {
        desenhar();
        return false;
      },
      terminar() {},
    },
  });
  // O palco muda com a janela; a linha de baixo, com a fonte e com o espaço entre as letras.
  const observador = new ResizeObserver(refazer);
  observador.observe(palco);
  observador.observe(pronto);

  return () => {
    observador.disconnect();
    animacao.desligar();
    // Ao girar o celular, a seção encolhe antes deste aviso: vale onde a pessoa estava até ali.
    const aindaDentro = mudouDeTamanho() ? dentro : estaDentro(secao);
    const reporParada = segurarPagina(secao);
    secao.toggleAttribute('data-rolando', false);
    if (aindaDentro) voltarAoComeco(secao);
    else reporParada();
  };
}
