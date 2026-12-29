import { CHEGAR, ateOFim, comoRef, entrarUmaVez } from '../../movimento/entrada';

function subir(foto: HTMLImageElement) {
  const subida = foto.animate([{ transform: 'translateY(60%)', offset: 0 }], {
    duration: 700,
    easing: CHEGAR,
  });
  // Quem vem pelo menu salta até aqui, e só então o navegador pede a foto: sem ela, subiria o vazio.
  if (!foto.complete) {
    subida.pause();
    // Cancelada na espera, por movimento reduzido, impressão ou tela girada, ela não recomeça.
    const seguir = () => {
      if (subida.playState === 'paused') subida.play();
    };
    foto.addEventListener('load', seguir, { once: true });
    foto.addEventListener('error', seguir, { once: true });
  }
  return subida;
}

/** A foto sobe de trás do cartão, uma vez (R-21). Use como ref na moldura que a corta. */
export const fotoQueSobe = comoRef((moldura) => {
  const partes = [...moldura.querySelectorAll('img')];
  const mover = () => ateOFim(partes.map(subir));
  return entrarUmaVez(moldura, { partes, visivel: 0.3, mover });
});
