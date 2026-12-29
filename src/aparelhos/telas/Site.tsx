import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Botao, Foto, Icone, Marca } from '../pecas';
import { TEXTOS } from './site.textos';
import './site.css';

/** O site de uma loja de móveis, com o que ela vende. */
export function Site({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  const produtos = [
    { nome: textos.poltrona, preco: textos.precoDaPoltrona, foto: 'foto-poltrona.webp' },
    { nome: textos.luminaria, preco: textos.precoDaLuminaria, foto: 'foto-luminaria.webp' },
    { nome: textos.vaso, preco: textos.precoDoVaso, foto: 'foto-vaso.webp' },
  ] as const;
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-site">
        <span className="tela-site-cabeca">
          <Marca nome={textos.empresa} icone="casa" cor="laranja" />
          <span className="tela-detalhe tela-site-menu">
            <span>{textos.produtos}</span>
            <span>{textos.sobre}</span>
            <span>{textos.contato}</span>
          </span>
          <Botao>{textos.falar}</Botao>
        </span>
        <span className="tela-site-destaque">
          <Foto nome="foto-moveis.webp" className="tela-site-fundo" />
          <span className="tela-site-chamada">
            <b>{textos.titulo}</b>
            <span>{textos.apoio}</span>
            <Botao>{textos.verCatalogo}</Botao>
          </span>
        </span>
        <span className="tela-site-produtos">
          {produtos.map(({ nome, preco, foto }, i) => (
            <span
              key={nome}
              className={`tela-cartao tela-site-produto ${i === 2 ? 'tela-detalhe' : ''}`}
            >
              <Foto nome={foto} className="tela-site-foto" />
              <span>
                <b>{nome}</b>
                <small>{preco}</small>
              </span>
              <span className="tela-site-mais">
                <Icone nome="mais" />
              </span>
            </span>
          ))}
        </span>
      </Notebook>
    </Quadro>
  );
}
