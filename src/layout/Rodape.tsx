import type { Textos } from '../textos/tipos';
import './rodape.css';

export function Rodape({ textos }: { textos: Textos }) {
  return (
    <footer className="rodape">
      <a className="logo" href="#top" aria-label={textos.leitor.logoDoRodape}>
        IVY
      </a>
      <nav aria-label={textos.leitor.menuDoRodape}>
        <ul>
          {Object.entries(textos.secoes).map(([id, nome]) => (
            <li key={id}>
              <a href={`#${id}`}>{nome}</a>
            </li>
          ))}
        </ul>
      </nav>
      <p>{textos.rodape}</p>
    </footer>
  );
}
