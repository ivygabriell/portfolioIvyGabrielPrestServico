import type { Textos } from '../textos/tipos';
import './cabecalho.css';

// "Pedir orçamento" entra como o terceiro filho: a grade do computador já guarda o lugar dele.
export function Cabecalho({ textos }: { textos: Textos }) {
  // O id é o destino dos logos. Sem ele, o #top sobe a página, mas o Tab segue de onde estava.
  return (
    <header id="top" className="cabecalho">
      <a className="logo" href="#top" aria-label={textos.leitor.logo}>
        IVY
      </a>
      <nav className="cabecalho-menu" aria-label={textos.leitor.menu}>
        <ul>
          {Object.entries(textos.secoes).map(([id, nome]) => (
            <li key={id}>
              <a href={`#${id}`}>{nome}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
