import { useEffect, useRef } from 'react';
import type { Textos } from '../textos/tipos';
// Primeiro: ele traz o estilo base, e o das outras partes vem depois.
import { Documento } from './Documento';
import { Bot } from '../componentes/Bot';
import '../componentes/botao-orcamento.css';
import { Aviso } from '../layout/Aviso';
import { Cabecalho } from '../layout/Cabecalho';
import { inicioDe } from '../layout/inicio-de';
import { animarBots } from '../movimento/bots';
import './nao-encontrada.css';

/** Até o bot parar entre os números, em milissegundos: a espera e a duração do estilo, e uma folga. */
const CHEGADA = 2100;

/** A página de um endereço errado. Ela não lê nem mostra o endereço. */
export function NaoEncontrada({ textos }: { textos: Textos }) {
  const { titulo, frase, apoio, botao } = textos.naoEncontrada;
  const numero = useRef<HTMLDivElement>(null);
  const voltar = useRef<HTMLAnchorElement>(null);
  const inicio = inicioDe(textos.lang);

  useEffect(() => {
    if (!numero.current) return;
    const comeco = performance.now();
    // Enquanto entra, o bot olha para onde vai; depois, para o botão.
    const olha = () => {
      const alvo = voltar.current?.getBoundingClientRect();
      if (!alvo || performance.now() - comeco < CHEGADA) return { x: -300, y: innerHeight / 2 };
      return { x: alvo.left + alvo.width / 2, y: alvo.top + alvo.height / 2 };
    };
    return animarBots(numero.current, { olha, salto: () => 330 }).desligar;
  }, []);

  return (
    <Documento textos={textos} titulo={titulo}>
      <a className="pular" href="#conteudo">
        {textos.pular}
      </a>
      <Cabecalho textos={textos} inicio={inicio} />
      <main id="conteudo" className="nao-encontrada" tabIndex={-1}>
        {/* Só desenho: o zero é o bot. */}
        <div className="nao-encontrada-numero" aria-hidden="true" ref={numero}>
          <span>4</span>
          <Bot cor="laranja" />
          <span>4</span>
        </div>
        <div className="nao-encontrada-texto">
          <div>
            <h1>{frase}</h1>
            <p>{apoio}</p>
          </div>
          <a className="botao" href={inicio} ref={voltar}>
            {botao}
          </a>
        </div>
      </main>
      <Aviso texto={textos.aviso} />
    </Documento>
  );
}
