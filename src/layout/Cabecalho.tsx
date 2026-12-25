import type { Textos } from '../textos/tipos';
import './cabecalho.css';

// "Pedir orçamento" entra como o terceiro filho: a grade do computador já guarda o lugar dele.
export function Cabecalho({ textos }: { textos: Textos }) {
  return (
    <header className="cabecalho">
      {/* #top é o começo do documento, com o cabeçalho: não precisa de um id.
          https://html.spec.whatwg.org/multipage/browsing-the-web.html#scrolling-to-a-fragment */}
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
