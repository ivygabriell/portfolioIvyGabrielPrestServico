import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { Conversa, FalaDaEmpresa, FalaDoCliente, Foto, Selo } from '../pecas';
import { TEXTOS } from './pizza.textos';
import './pizza.css';

/** O pedido de uma pizza, anotado e confirmado na conversa. */
export function Pizza({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-celular">
      <Celular>
        <Conversa
          selo={<Selo icone="estrela" cor="laranja" />}
          empresa={textos.empresa}
          situacao={textos.situacao}
          dia={textos.dia}
          mensagem={textos.mensagem}
        >
          <FalaDoCliente hora="19:52">{textos.grande}</FalaDoCliente>
          <FalaDaEmpresa hora="19:52">{textos.qualSabor}</FalaDaEmpresa>
          <span className="tela-pizza-sabor">
            <Foto nome="foto-pizza.webp" className="tela-pizza-foto" />
            <b>{textos.sabor}</b>
            <b>{textos.precoDaPizza}</b>
          </span>
          <FalaDoCliente hora="19:53">{textos.essa}</FalaDoCliente>
          <span className="tela-pizza-pedido">
            <b>{textos.seuPedido}</b>
            <span>
              {textos.item}
              <b>{textos.valorDoItem}</b>
            </span>
            <span>
              {textos.entrega}
              <b>{textos.valorDaEntrega}</b>
            </span>
            <span className="tela-pizza-total">
              {textos.total}
              <b>{textos.valorTotal}</b>
            </span>
            <span className="tela-pizza-confirmar">{textos.confirmar}</span>
          </span>
          <FalaDaEmpresa hora="19:54">{textos.confirmado}</FalaDaEmpresa>
        </Conversa>
      </Celular>
    </Quadro>
  );
}
