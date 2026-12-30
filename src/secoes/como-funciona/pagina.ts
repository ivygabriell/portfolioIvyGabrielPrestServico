// O lugar da página quando "Como funciona" muda de altura (R-15). Onde o desenho cabe, ela já sai do
// build com a altura final (como-funciona.css). Muda nos outros casos: a janela que cresceu, o celular
// que girou, o movimento que a pessoa liberou ou o texto aumentado, que não deixa o desenho caber.

export const PERMITIDO = '(prefers-reduced-motion: no-preference)';

/** Só rola se há o que andar: no WebKit, até um scrollBy de zero corta a rolagem animada da pessoa. */
function rolarPor(top: number) {
  if (Math.abs(top) >= 1) scrollBy({ top, behavior: 'instant' });
}

/** Se a pessoa está dentro da seção: ela já passou do alto da tela, e ainda cobre metade dela. */
export function estaDentro(secao: Element) {
  const { top, bottom } = secao.getBoundingClientRect();
  return top <= 0 && bottom >= innerHeight / 2;
}

/**
 * Lembra o que a pessoa está vendo antes de a altura da seção mudar. O que devolve se chama depois, e
 * repõe a página no lugar. O Safari não segura a rolagem sozinho, e quem abre um link para uma seção
 * de baixo pararia no meio desta.
 */
export function segurarPagina(secao: Element) {
  const antes = secao.getBoundingClientRect();
  return () => {
    if (antes.bottom >= innerHeight / 2) return;
    rolarPor(secao.getBoundingClientRect().bottom - antes.bottom);
  };
}

/** Leva ao começo da seção: ela encolheu com a pessoa dentro. */
export const voltarAoComeco = (secao: Element) => rolarPor(secao.getBoundingClientRect().top);
