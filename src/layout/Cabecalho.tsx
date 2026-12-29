import { useRef, type MouseEvent, type ReactNode } from 'react';
import { AcaoConversa, BotaoConversa } from '../componentes/BotaoConversa';
import { letrasQueGiram } from '../movimento/letras';
import type { Textos } from '../textos/tipos';
import './cabecalho.css';
import { BotaoDeSom } from './BotaoDeSom';
import { BotaoDeTema } from './BotaoDeTema';
import { inicioDe } from './inicio-de';
import { secaoAtual } from './secao-atual';

/** Põe no link a seção atual, na hora de acionar: serve também para abrir em outra aba. */
function levarSecao({ currentTarget }: MouseEvent<HTMLAnchorElement>) {
  const titulos = [...document.querySelectorAll('main :is(h1, h2)')].map((titulo) => ({
    id: titulo.closest('section')?.id ?? '',
    y: titulo.getBoundingClientRect().top,
  }));
  // A rolagem pode parar numa fração de pixel antes do fim.
  const noFim = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  currentTarget.hash = secaoAtual(titulos, location.hash, innerHeight, noFim);
}

interface PropsDoIdioma {
  lang: string;
  children: ReactNode;
  className?: string;
  rotulo?: string;
  aoEscolher?: () => void;
}

function LinkDeIdioma({ lang, children, className, rotulo, aoEscolher }: PropsDoIdioma) {
  return (
    <a
      className={className}
      href={inicioDe(lang)}
      lang={lang}
      hrefLang={lang}
      aria-label={rotulo}
      // O botão do meio e o menu de contexto não disparam o clique; o teclado só dispara ele.
      onPointerDown={levarSecao}
      onContextMenu={levarSecao}
      onClick={(evento) => {
        levarSecao(evento);
        aoEscolher?.();
      }}
    >
      {children}
    </a>
  );
}

interface Props {
  textos: Textos;
  /** O endereço da página inicial, numa página que não é ela: as seções estão lá. */
  inicio?: string;
}

export function Cabecalho({ textos, inicio = '' }: Props) {
  const lista = useRef<HTMLUListElement>(null);
  // Num navegador sem popover, a lista fica sempre à vista: não há o que fechar.
  const fechar = () => lista.current?.hidePopover?.();
  const { curto, nome: nomeDoIdioma } = textos.outroIdioma;
  const outroIdioma = textos.lang === 'en' ? 'pt-BR' : 'en';

  // O id é o destino dos logos. Sem ele, o #top sobe a página, mas o Tab segue de onde estava.
  return (
    <header id="top" className="cabecalho">
      <a className="logo" href={inicio || '#top'} aria-label={textos.leitor.logo}>
        IVY
      </a>
      {/* No celular, os ajustes ficam antes do Menu; no computador, depois dele. Cada largura tem os
          seus, para o Tab seguir a ordem da tela. O do som vem antes do do tema, nos dois. */}
      <div className="cabecalho-ajustes cabecalho-so-celular">
        <BotaoDeSom nome={textos.som} />
        <BotaoDeTema nome={textos.temaEscuro} />
      </div>
      <nav className="cabecalho-menu" aria-label={textos.leitor.menu}>
        {/* O navegador abre, fecha com Esc e com o toque fora, devolve o foco e anuncia o estado.
            https://developer.mozilla.org/docs/Web/API/Popover_API/Using */}
        <button type="button" popoverTarget="cabecalho-lista" data-som="menu">
          {textos.botaoDoMenu}
          <span className="cabecalho-barras" aria-hidden="true" />
        </button>
        <ul id="cabecalho-lista" popover="auto" ref={lista}>
          {Object.entries(textos.secoes).map(([id, nome]) => (
            <li key={id}>
              <a href={`${inicio}#${id}`} onClick={fechar}>
                {nome}
              </a>
            </li>
          ))}
          <li className="cabecalho-so-celular">
            <LinkDeIdioma lang={outroIdioma} aoEscolher={fechar}>
              {nomeDoIdioma}
            </LinkDeIdioma>
          </li>
          <li className="cabecalho-so-celular cabecalho-comecar">
            <BotaoConversa texto={textos.comecar} />
          </li>
        </ul>
      </nav>
      <div className="cabecalho-direita">
        <LinkDeIdioma
          lang={outroIdioma}
          className="cabecalho-idioma"
          rotulo={`${curto}, ${nomeDoIdioma}`}
        >
          {curto}
        </LinkDeIdioma>
        <div className="cabecalho-ajustes">
          <BotaoDeSom nome={textos.som} />
          <BotaoDeTema nome={textos.temaEscuro} />
        </div>
        <AcaoConversa className="botao" data-som="comeca" ref={letrasQueGiram}>
          {textos.comecar}
        </AcaoConversa>
      </div>
    </header>
  );
}
