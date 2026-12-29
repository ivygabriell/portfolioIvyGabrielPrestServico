import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Icone, PaginaDeSite } from '../pecas';
import { TEXTOS } from './pronto.textos';
import './pronto.css';

/** O modelo de site igual para todo mundo: cinza, com palavras de modelo e nada da empresa. */
export function Pronto({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-pronto">
        <PaginaDeSite
          marca={
            <span className="tela-pronto-marca">
              <span className="tela-pronto-logo" />
              {textos.marca}
            </span>
          }
          menu={[textos.pagina1, textos.pagina2, textos.contato]}
          contato={textos.botao}
          titulo={textos.titulo}
          apoio={textos.apoio}
          acao={textos.saibaMais}
          imagem={
            <span className="tela-pronto-imagem">
              <Icone nome="foto" />
              {textos.imagem}
            </span>
          }
        >
          {[textos.texto1, textos.texto2, textos.texto3].map((texto, i) => (
            <span className={`tela-cartao ${i === 2 ? 'tela-detalhe' : ''}`} key={texto}>
              <span>
                <b>{texto}</b>
                <small>{textos.escrevaAqui}</small>
              </span>
            </span>
          ))}
        </PaginaDeSite>
      </Notebook>
    </Quadro>
  );
}
