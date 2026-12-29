import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Botao, Icone, Indicadores, Marca } from '../pecas';
import { CelularDeEntrada } from './Entrar';
import { TEXTOS } from './saas.textos';
import './saas.css';

type Textos = (typeof TEXTOS)[Idioma];

function Painel({ textos }: { textos: Textos }) {
  return (
    <span className="tela-cortada tela-saas-painel">
      <span className="tela-saas-janela">
        <span className="tela-saas-endereco">{textos.endereco}</span>
      </span>
      <Indicadores
        itens={[
          {
            nome: textos.clientes,
            valor: '38',
            apoio: textos.novos,
            melhora: true,
            cor: 'cobalto',
            serie: [3, 8, 14, 19, 26, 33, 38],
          },
          {
            nome: textos.receita,
            valor: textos.valorDaReceita,
            apoio: textos.assinaturas,
            melhora: true,
            cor: 'verde',
            serie: [200, 480, 700, 980, 1300, 1600, 1862],
          },
          {
            nome: textos.emTeste,
            valor: '11',
            apoio: textos.terminam,
            cor: 'mostarda',
            serie: [5, 7, 6, 9, 8, 10, 11],
          },
        ]}
      />
    </span>
  );
}

/** O site do produto no notebook e a entrada dele no celular. */
export function Saas({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-saas">
      <Notebook lugar="notebook-saas" className="tela-saas">
        <span className="tela-saas-topo">
          <Marca nome={textos.marca} icone="raio" cor="tinta" />
          <span className="tela-detalhe tela-saas-menu">
            <span>{textos.recursos}</span>
            <span>{textos.planos}</span>
            <span>{textos.ajuda}</span>
          </span>
          <b>{textos.entrar}</b>
          <Botao>{textos.criarConta}</Botao>
        </span>
        <span className="tela-saas-chamada">
          <b className="tela-saas-titulo">{textos.titulo}</b>
          <span className="tela-saas-apoio">{textos.apoio}</span>
          <Botao>{textos.criarGratis}</Botao>
          <small>
            <Icone nome="ok" />
            {textos.semCartao}
          </small>
        </span>
        <Painel textos={textos} />
      </Notebook>
      <CelularDeEntrada idioma={idioma} lugar="celular-saas" />
    </Quadro>
  );
}
