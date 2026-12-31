// O que não pode andar quando a pessoa toca num título que abre e fecha (R-08, R-12).
import type { Locator } from '@playwright/test';

/** Nada andou: a página, o botão do título, o texto dele, na altura e para o lado, e os títulos de cima. */
export const PARADO = { pagina: 0, titulo: 0, texto: 0, lado: 0, acima: 0 };

/** A distância do título ao alto da tela, como a de um polegar no meio dela. */
const NO_MEIO = 420;
/** O título cortado pelo alto da tela: ali o Firefox segura a página por outra parte. */
export const CORTADO = -10;

/**
 * Põe o título no meio da tela, ou a outra distância do alto, toca nele e mede, a cada quadro até a seção parar, quanto andaram a
 * página, ele, o texto dele e os títulos acima dele. Devolve o maior desvio de cada um, em pixels inteiros: menos de um
 * pixel é arredondamento.
 *
 * A demora ocupa o aparelho depois do toque, antes do primeiro quadro. A seção parou quando fica dez
 * quadros sem se animar: a transição começa um pouco depois do toque.
 */
export const tocarEMedir = (titulo: Locator, demora = 0, distancia = NO_MEIO) =>
  titulo.evaluate(
    async (botao: HTMLButtonElement, { distancia, demora }) => {
      const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
      const secao = botao.closest('section');
      if (!secao) throw new Error('o título não está numa seção');
      const animada = () => secao.getAnimations({ subtree: true }).some(mudaDeTamanho);
      const mudaDeTamanho = (animacao: Animation) =>
        animacao instanceof CSSTransition &&
        /grid|padding|height/.test(animacao.transitionProperty);

      scrollBy({ top: botao.getBoundingClientRect().top - distancia, behavior: 'instant' });
      // Enquanto entra, o bloco ainda está abaixo do lugar dele.
      const entrando = () =>
        [...secao.querySelectorAll('li')].some((bloco) => bloco.getAnimations().length > 0);
      while (entrando()) await quadro();
      // O navegador ainda pode ajustar a rolagem no quadro seguinte.
      await quadro();
      await quadro();

      const todos = [...secao.querySelectorAll('h3 button')];
      const ateEle = todos.slice(0, todos.indexOf(botao) + 1);
      const altos = () => ateEle.map((outro) => outro.getBoundingClientRect().top);
      // O texto pode andar dentro do botão, que fica no lugar.
      const letras = document.createRange();
      letras.selectNodeContents(botao);
      const [antes, texto, rolagem] = [altos(), letras.getBoundingClientRect(), scrollY];
      const desvios = { pagina: 0, titulo: 0, texto: 0, lado: 0, acima: 0 };
      function anotar() {
        const andaram = altos().map((alto, i) => Math.abs(alto - (antes[i] ?? NaN)));
        desvios.titulo = Math.max(desvios.titulo, andaram.pop() ?? NaN);
        desvios.acima = Math.max(desvios.acima, ...andaram);
        const { top, left } = letras.getBoundingClientRect();
        desvios.texto = Math.max(desvios.texto, Math.abs(top - texto.top));
        desvios.lado = Math.max(desvios.lado, Math.abs(left - texto.left));
        desvios.pagina = Math.max(desvios.pagina, Math.abs(scrollY - rolagem));
      }

      botao.click();
      // O React responde ao toque aqui.
      await Promise.resolve();
      const livre = performance.now() + demora;
      while (performance.now() < livre);
      for (let parados = 0; parados < 10; parados += 1) {
        await quadro();
        if (animada()) parados = 0;
        anotar();
      }
      return {
        pagina: Math.floor(desvios.pagina),
        titulo: Math.floor(desvios.titulo),
        texto: Math.floor(desvios.texto),
        lado: Math.floor(desvios.lado),
        acima: Math.floor(desvios.acima),
      };
    },
    { distancia, demora },
  );

/**
 * Fecha o título aberto e para as animações do item no primeiro milissegundo. Devolve quanto da altura
 * do que abriu ainda está ali, de 0 a 1: ele fecha aos poucos, e não de uma vez.
 */
export const alturaAoFechar = (titulo: Locator) =>
  titulo.evaluate(async (botao: HTMLButtonElement) => {
    const item = botao.closest('li');
    if (!item) throw new Error('o título não está num item');
    const conteudo = () =>
      item.getBoundingClientRect().height - botao.getBoundingClientRect().height;
    const aberto = conteudo();
    botao.click();
    // O React responde ao toque aqui.
    await Promise.resolve();
    for (const animacao of item.getAnimations({ subtree: true })) {
      animacao.pause();
      animacao.currentTime = 1;
    }
    return conteudo() / aberto;
  });
