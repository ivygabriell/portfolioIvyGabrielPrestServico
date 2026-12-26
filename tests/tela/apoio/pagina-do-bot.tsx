// Uma página só de teste, com o bot no estilo do site. Nenhum build a inclui: quem a gera e serve
// é o bancada.ts.
import { useEffect, useRef } from 'react';
import { Bot } from '../../../src/componentes/Bot';
import { animarBots } from '../../../src/movimento/bots';
import { Documento } from '../../../src/paginas/Documento';
import { pt } from '../../../src/textos/pt';
import './pagina-do-bot.css';

export function PaginaDoBot() {
  const cena = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (cena.current) return animarBots(cena.current).desligar;
  }, []);
  return (
    <Documento textos={pt}>
      <main>
        <h1>Bancada do bot</h1>
        <div className="bancada-cena" ref={cena}>
          <Bot cor="laranja" />
          <Bot cor="cobalto" />
        </div>
        <div className="bancada-longe" />
      </main>
    </Documento>
  );
}
