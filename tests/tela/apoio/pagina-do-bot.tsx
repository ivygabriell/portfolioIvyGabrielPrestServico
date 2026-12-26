// Uma página só de teste, com o bot no estilo do site. Nenhum build a inclui: quem a gera e serve
// é o bancada.ts.
import { Bot } from '../../../src/componentes/Bot';
import { Documento } from '../../../src/paginas/Documento';
import { pt } from '../../../src/textos/pt';
import './pagina-do-bot.css';

export function PaginaDoBot() {
  return (
    <Documento textos={pt}>
      <main>
        <h1>Bancada do bot</h1>
        <div className="bancada-cena">
          <Bot cor="laranja" />
          <Bot cor="cobalto" />
        </div>
      </main>
    </Documento>
  );
}
