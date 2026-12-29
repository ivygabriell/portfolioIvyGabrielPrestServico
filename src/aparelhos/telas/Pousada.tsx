import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Botao, Foto, Marca, PaginaDeSite } from '../pecas';
import { TEXTOS } from './pousada.textos';
import './pousada.css';

/** O site de uma pousada: o lugar e as datas para reservar. */
export function Pousada({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  const reserva = [
    { nome: textos.chegada, valor: textos.diaDaChegada },
    { nome: textos.saida, valor: textos.diaDaSaida },
    { nome: textos.pessoas, valor: textos.quantas },
  ];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-pousada">
        <PaginaDeSite
          marca={<Marca nome={textos.marca} icone="casa" cor="verde" />}
          menu={[textos.quartos, textos.oLugar, textos.comoChegar]}
          contato={textos.contato}
          titulo={textos.titulo}
          apoio={textos.apoio}
          acao={textos.verQuartos}
          imagem={<Foto nome="foto-serra.webp" className="tela-pagina-foto" />}
        >
          <span className="tela-cartao tela-pousada-reserva">
            {reserva.map(({ nome, valor }) => (
              <span key={nome}>
                <small>{nome}</small>
                <b>{valor}</b>
              </span>
            ))}
            <Botao>{textos.verDatas}</Botao>
          </span>
        </PaginaDeSite>
      </Notebook>
    </Quadro>
  );
}
