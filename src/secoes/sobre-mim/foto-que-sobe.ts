import { CHEGAR, ateOFim, comoRef, entrarUmaVez } from '../../movimento/entrada';

/** A foto sobe de trás do cartão, uma vez (R-21). Use como ref na moldura que a corta. */
export const fotoQueSobe = comoRef((moldura) => {
  const partes = [...moldura.querySelectorAll('img')];
  const mover = () =>
    ateOFim(
      partes.map((foto) =>
        foto.animate([{ transform: 'translateY(60%)', offset: 0 }], {
          duration: 700,
          easing: CHEGAR,
        }),
      ),
    );
  return entrarUmaVez(moldura, { partes, visivel: 0.3, mover });
});
