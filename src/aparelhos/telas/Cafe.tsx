import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Foto, Icone, Marca, PaginaDeSite } from '../pecas';
import { TEXTOS } from './cafe.textos';
import './cafe.css';

/** O site de uma cafeteria: o cardápio e o contato em uma página. */
export function Cafe({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  const produtos = [
    { nome: textos.coado, preco: textos.precoDoCoado, foto: 'foto-coado.webp' },
    { nome: textos.cappuccino, preco: textos.precoDoCappuccino, foto: 'foto-cappuccino.webp' },
    { nome: textos.bolo, preco: textos.precoDoBolo, foto: 'foto-bolo.webp' },
  ] as const;
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-cafe">
        <PaginaDeSite
          marca={<Marca nome={textos.marca} icone="estrela" cor="mostarda" />}
          menu={[textos.cardapio, textos.aCasa, textos.comoChegar]}
          contato={textos.contato}
          titulo={textos.titulo}
          apoio={textos.horario}
          acao={textos.verCardapio}
          imagem={<Foto nome="foto-cafe.webp" className="tela-pagina-foto" />}
        >
          {produtos.map(({ nome, preco, foto }, i) => (
            <span className={`tela-cartao ${i === 2 ? 'tela-detalhe' : ''}`} key={foto}>
              <Foto nome={foto} className="tela-cafe-foto" />
              <span>
                <b>{nome}</b>
                <small>{preco}</small>
              </span>
              <span className="tela-cafe-mais">
                <Icone nome="mais" />
              </span>
            </span>
          ))}
        </PaginaDeSite>
      </Notebook>
    </Quadro>
  );
}
