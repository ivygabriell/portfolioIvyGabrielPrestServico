import { AcaoConversa, IconeConversa } from '../componentes/BotaoConversa';
import { blocosEmSequencia } from '../movimento/entrada';
import { logoQueSobe } from '../movimento/letras';
import type { Textos } from '../textos/tipos';
import './rodape.css';

function Alfinete() {
  return (
    <svg className="rodape-alfinete" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21c5-5.5 7-8.5 7-11.5a7 7 0 0 0-14 0C5 12.5 7 15.5 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
    </svg>
  );
}

export function Rodape({ textos }: { textos: Textos }) {
  return (
    <footer className="rodape">
      <a className="logo" href="#top" aria-label={textos.leitor.logoDoRodape} ref={logoQueSobe}>
        IVY
      </a>
      <nav aria-label={textos.leitor.menuDoRodape}>
        <ul ref={blocosEmSequencia}>
          {Object.entries(textos.secoes).map(([id, nome]) => (
            <li key={id}>
              <a href={`#${id}`}>{nome}</a>
            </li>
          ))}
        </ul>
      </nav>
      <p>
        <AcaoConversa className="rodape-conversa">
          <IconeConversa />
          {textos.rodape.whatsapp}
        </AcaoConversa>
        <span>
          <Alfinete />
          {textos.rodape.cidade}
        </span>
        <span>{textos.rodape.direitos}</span>
      </p>
    </footer>
  );
}
