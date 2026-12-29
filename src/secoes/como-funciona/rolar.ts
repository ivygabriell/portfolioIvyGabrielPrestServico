// Prende o desenho de "Como funciona" à rolagem (R-09). Só liga onde o movimento é permitido e o
// desenho cabe; nos outros casos, a seção fica como saiu do build, com as quatro etapas prontas.
import { animarBots } from '../../movimento/bots';
import { cameraEm, enquadrar, linhaNaRolagem } from './linha';

const PERMITIDO = '(prefers-reduced-motion: no-preference)';

/** Avisa quando a seção pode passar a rolar, ou deve voltar às etapas prontas. */
export function acompanharPermissao(avisar: (pode: boolean) => void) {
  const fim = new AbortController();
  const { signal } = fim;
  const permitido = matchMedia(PERMITIDO);
  const conferir = () => avisar(permitido.matches);
  conferir();
  permitido.addEventListener('change', conferir, { signal });
  // A janela que cresceu pode voltar a ter espaço.
  addEventListener('resize', conferir, { signal });
  return () => fim.abort();
}

/**
 * Lembra o que a pessoa está vendo antes de a altura da seção mudar. O que devolve se chama depois, e
 * repõe a página no lugar. O Safari não segura a rolagem sozinho, e quem abre um link para uma seção
 * de baixo pararia no meio desta.
 */
function segurarPagina(secao: Element) {
  const antes = secao.getBoundingClientRect();
  return () => {
    const { top, bottom } = secao.getBoundingClientRect();
    if (antes.top >= 0) return;
    if (antes.bottom < innerHeight / 2) rolarPor(bottom - antes.bottom);
    // Quem estava dentro dela ficaria depois do fim: volta ao começo das etapas prontas.
    else if (bottom < innerHeight) rolarPor(top);
  };
}
const rolarPor = (top: number) => scrollBy({ top, behavior: 'instant' });

const achar = <T extends Element = HTMLElement>(dentro: Element, seletor: string) => {
  const parte = dentro.querySelector<T>(seletor);
  if (!parte) throw new Error(`"Como funciona" sem ${seletor}`);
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
  const pronto = achar(secao, '.como-pronto');
  const bot = achar(secao, '.bot');
  const itens = [...secao.querySelectorAll('li')];
  const linhas = [...secao.querySelectorAll<SVGPathElement>('.como-linha')];
  function medir() {
    const medidas = {
      largura: palco.clientWidth,
      altura: palco.clientHeight,
      visivel: cabeca.clientHeight,
      lado: parseFloat(getComputedStyle(cabeca).paddingLeft),
      titulo: achar(cabeca, 'h2').offsetTop + achar(cabeca, 'h2').offsetHeight,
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
    return novo;
  }

  const repor = segurarPagina(secao);
  secao.toggleAttribute('data-rolando', true);
  let quadro = medir();
  if (!quadro.cabe) {
    secao.toggleAttribute('data-rolando', false);
    return undefined;
  }
  repor();

  let ultimoTopo: number | undefined;
  function desenhar() {
    const { top, height } = secao.getBoundingClientRect();
    if (top === ultimoTopo) return;
    ultimoTopo = top;
    const altura = palco.clientHeight;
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
    quadro = medir();
    if (!quadro.cabe) return naoCabeMais();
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
    const reporParada = segurarPagina(secao);
    secao.toggleAttribute('data-rolando', false);
    reporParada();
  };
}
