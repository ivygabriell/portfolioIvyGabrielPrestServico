// Prende o desenho de "Como funciona" à rolagem (R-09). Só liga onde o movimento é permitido e o
// desenho cabe; nos outros casos, a seção fica como saiu do build, com as quatro etapas prontas.
import { animarBots } from '../../movimento/bots';
import { cameraEm, enquadrar, linhaNaRolagem, separados } from './linha';
import { PERMITIDO, estaDentro, segurarPagina, voltarAoComeco } from './pagina';

const achar = (dentro: Element, seletor: string) => {
  const parte = dentro.querySelector<HTMLElement>(seletor);
  if (!parte) throw new Error(`a seção não tem ${seletor}`);
  return parte;
};

/** Quantas vezes a escala se acerta, no máximo: a conta chega a menos de 1 px antes disso. */
const VOLTAS = 10;

/** A largura das letras, e não a da caixa, que sobra à direita. */
function larguraDoTexto(texto: Element) {
  const letras = document.createRange();
  letras.selectNodeContents(texto);
  return letras.getBoundingClientRect().width;
}
const maiorTexto = (etapa: Element) =>
  Math.max(...[...etapa.querySelectorAll('h3, p')].map(larguraDoTexto));

/**
 * Chama quando a seção está fora da tela. Ligada à vista, ela trocaria as etapas prontas pelo desenho
 * na frente da pessoa. Os 2 px deixam de fora quem parou na seção de baixo, encostada nesta.
 */
function quandoSair(secao: Element, sair: () => void) {
  const observador = new IntersectionObserver(
    (entradas) => {
      if (entradas.at(-1)?.isIntersecting !== false) return;
      observador.disconnect();
      sair();
    },
    { rootMargin: '-2px 0px' },
  );
  observador.observe(secao);
  return () => observador.disconnect();
}

/**
 * Entrega o que prende a seção à rolagem quando ela pode rolar, e nada quando deve voltar às etapas
 * prontas. A janela é um elemento da altura da tela com a barra do navegador à vista: a barra que some
 * no meio da rolagem não conta. A volta desliga.
 */
export function acompanharPermissao(
  secao: HTMLElement,
  avisar: (prender: typeof prenderNaRolagem | undefined) => void,
) {
  const janela = achar(secao, '.como-janela');
  const fim = new AbortController();
  const { signal } = fim;
  const permitido = matchMedia(PERMITIDO);
  const tamanho = () => `${innerWidth} ${janela.clientHeight}`;
  let ultimo: string;
  // O tamanho em que faltou espaço pode não ter tido aviso da janela: sem anotá-lo aqui, a volta ao
  // tamanho de antes não pareceria mudança.
  const prender: typeof prenderNaRolagem = (parte, naoCabeMais) =>
    prenderNaRolagem(parte, () => {
      ultimo = tamanho();
      naoCabeMais();
    });
  function conferir() {
    ultimo = tamanho();
    // O WebKit às vezes roda o script antes de o CSS chegar, e a janela ainda não tem altura. Decidir
    // aí tiraria a altura reservada, e a pessoa perderia o lugar: espera a página carregar.
    if (janela.clientHeight === 0) return;
    const pode = permitido.matches;
    // Rolando, quem mede é o prenderNaRolagem: este aviso anularia o dele, de que não cabe mais.
    if (pode && secao.hasAttribute('data-rolando')) return;
    // Parada, ela não guarda a altura de quando rola, nem se o movimento for liberado depois.
    if (!pode) secao.toggleAttribute('data-decidida', true);
    avisar(pode ? prender : undefined);
  }
  // A janela que cresceu pode voltar a ter espaço.
  const mudou = () => {
    if (tamanho() !== ultimo) conferir();
  };
  const desistir = quandoSair(secao, () => {
    conferir();
    permitido.addEventListener('change', conferir, { signal });
    addEventListener('resize', mudou, { signal });
    addEventListener('load', mudou, { signal });
  });
  return () => {
    desistir();
    fim.abort();
  };
}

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
  const ultima = achar(secao, 'li:last-child');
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
      pronto: pronto.offsetTop,
      bot: bot.offsetWidth,
    };
    const desenharEm = (escala: number) => palco.style.setProperty('--k', escala.toFixed(4));
    // A letra e a largura dos textos seguem a escala, e a altura deles muda a escala: acerta em voltas.
    let { escala } = enquadrar({ ...medidas, textos: 0, ultimo: 0 });
    let textos = 0;
    for (let volta = 0; volta < VOLTAS; volta += 1) {
      desenharEm(escala);
      textos = Math.max(...itens.map((item) => item.offsetHeight));
      const seguinte = enquadrar({ ...medidas, textos, ultimo: 0 }).escala;
      if (seguinte === escala) break;
      escala = seguinte;
    }
    desenharEm(escala);
    const novo = enquadrar({ ...medidas, textos, ultimo: maiorTexto(ultima) });
    palco.style.setProperty('--chao', `${novo.chao.toFixed(1)}px`);
    const cabe = novo.cabe && separados(itens.map(maiorTexto), novo.escala);
    return { ...novo, cabe, largura: medidas.largura, altura: medidas.altura };
  }

  const repor = segurarPagina(secao);
  secao.toggleAttribute('data-decidida', true);
  secao.toggleAttribute('data-rolando', true);
  let quadro = posicionar();
  if (!quadro.cabe) {
    secao.toggleAttribute('data-rolando', false);
    // Sai também a altura que o CSS tinha reservado.
    repor();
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
  // A fonte que chega depois muda a largura dos textos sem mudar a caixa deles.
  let ligada = true;
  void document.fonts.ready.then(() => {
    if (ligada) refazer();
  });

  return () => {
    ligada = false;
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
