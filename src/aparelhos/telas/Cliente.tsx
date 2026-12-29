import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { BarraDoCelular, Foto, Icone, Selo } from '../pecas';
import { TEXTOS } from './cliente.textos';
import './cliente.css';

/** O aplicativo que o cliente da empresa usa, com o pedido a caminho. */
export function Cliente({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  const [, nome = ''] = textos.ola.split(', ');
  const atalhos = [
    { nome: textos.pedir, icone: 'caixa', cor: 'laranja' },
    { nome: textos.agendar, icone: 'agenda', cor: 'mostarda' },
    { nome: textos.pagar, icone: 'cartao', cor: 'verde' },
    { nome: textos.ajuda, icone: 'ajuda', cor: 'azul' },
  ] as const;
  const produtos = [
    { nome: textos.poltrona, preco: textos.precoDaPoltrona, foto: 'foto-poltrona.webp' },
    { nome: textos.luminaria, preco: textos.precoDaLuminaria, foto: 'foto-luminaria.webp' },
  ] as const;
  const abas = [
    { nome: textos.inicio, icone: 'casa' },
    { nome: textos.pedidos, icone: 'caixa' },
    { nome: textos.agenda, icone: 'agenda' },
    { nome: textos.perfil, icone: 'gente' },
  ] as const;
  return (
    <Quadro className="quadro-celular">
      <Celular>
        <BarraDoCelular />
        <span className="tela-cliente-ola">
          <span>
            <small>{textos.empresa}</small>
            <b>{textos.ola}</b>
          </span>
          <span className="tela-inicial tela-inicial-rosa" data-inicial={nome.charAt(0)} />
        </span>
        <span className="tela-cliente-pedido">
          <span className="tela-cliente-entrega">
            <Selo icone="caminhao" cor="cobalto" />
            <span>
              <b>{textos.aCaminho}</b>
              <small>{textos.chegada}</small>
            </span>
          </span>
          <span className="tela-cliente-etapas">
            <span />
            <span />
            <span />
            <span />
          </span>
        </span>
        <span className="tela-cliente-atalhos">
          {atalhos.map(({ nome, icone, cor }) => (
            <span key={nome}>
              <span className={`tela-cliente-atalho tela-cliente-${cor}`}>
                <Icone nome={icone} />
              </span>
              {nome}
            </span>
          ))}
        </span>
        <span className="tela-cliente-titulo">
          <b>{textos.feitoParaVoce}</b>
          <span>{textos.verTudo}</span>
        </span>
        <span className="tela-cliente-produtos">
          {produtos.map(({ nome, preco, foto }) => (
            <span className="tela-cartao tela-cliente-produto" key={nome}>
              <Foto nome={foto} className="tela-cliente-foto" />
              <b>{nome}</b>
              <small>{preco}</small>
            </span>
          ))}
        </span>
        <span className="tela-cliente-abas">
          {abas.map(({ nome, icone }) => (
            <span key={nome}>
              <Icone nome={icone} />
              {nome}
            </span>
          ))}
        </span>
      </Celular>
    </Quadro>
  );
}
