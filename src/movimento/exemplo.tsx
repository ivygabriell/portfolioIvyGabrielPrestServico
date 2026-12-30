// O exemplo do LEIA.md. Ele compila com o site, mas nenhuma página o usa: só os testes.
import { useEffect, useRef, useState } from 'react';
import { BotaoConversa } from '../componentes/BotaoConversa';
import { quandoChegar } from './depois';
import { blocosEmSequencia, tituloQueSobe } from './refs';

export function Exemplo() {
  const cena = useRef<HTMLDivElement>(null);
  const [comecou, setComecou] = useState(false);
  useEffect(() => {
    const { current } = cena;
    if (current)
      return quandoChegar(({ quandoCalma }) => quandoCalma(current, () => setComecou(true)));
  }, []);
  return (
    <section>
      <h2 ref={tituloQueSobe}>Um título de seção</h2>
      <ul ref={blocosEmSequencia}>
        <li>Primeiro bloco</li>
        <li>Segundo bloco</li>
      </ul>
      <BotaoConversa texto="Vamos começar" />
      {/* Sem o data-comecou, o CSS da seção mostra o desenho final. */}
      <div ref={cena} data-comecou={comecou || undefined}>
        A cena
      </div>
    </section>
  );
}
