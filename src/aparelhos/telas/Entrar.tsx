import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { BarraDoCelular, Botao, Icone } from '../pecas';
import { TEXTOS } from './entrar.textos';
import './entrar.css';

interface PropsDoCelular {
  idioma: Idioma;
  lugar?: string;
}

/** Só o celular, para outra tela o pôr no quadro dela. */
export function CelularDeEntrada({ idioma, lugar }: PropsDoCelular) {
  const textos = TEXTOS[idioma];
  return (
    <Celular lugar={lugar}>
      <BarraDoCelular />
      <span className="tela-entrar">
        <span className="tela-entrar-simbolo">
          <Icone nome="raio" />
        </span>
        <b className="tela-entrar-boas-vindas">{textos.bemVindo}</b>
        <span className="tela-entrar-convite">{textos.entre}</span>
        <b>{textos.email}</b>
        <span className="tela-entrar-campo">{textos.enderecoDeEmail}</span>
        <b>{textos.senha}</b>
        <span className="tela-entrar-campo">••••••••••</span>
        <b className="tela-entrar-esqueci">{textos.esqueci}</b>
        <Botao>{textos.entrar}</Botao>
        <span className="tela-entrar-outra">
          <Botao>{textos.criarConta}</Botao>
        </span>
      </span>
    </Celular>
  );
}

/** A entrada do produto no celular. */
export function Entrar({ idioma }: { idioma: Idioma }) {
  return (
    <Quadro className="quadro-celular">
      <CelularDeEntrada idioma={idioma} />
    </Quadro>
  );
}
