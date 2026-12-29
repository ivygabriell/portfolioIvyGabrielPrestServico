import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Foto, Icone, Marca, PaginaDeSite } from '../pecas';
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
        <PaginaDeSite
          marca={<Marca nome={textos.empresa} icone="casa" cor="laranja" />}
          menu={[textos.produtos, textos.sobre, textos.contato]}
          contato={textos.falar}
          titulo={textos.titulo}
          apoio={textos.apoio}
          acao={textos.verCatalogo}
          imagem={<Foto nome="foto-moveis.webp" className="tela-pagina-foto" />}
        >
          {produtos.map(({ nome, preco, foto }, i) => (
            <span key={nome} className={`tela-cartao ${i === 2 ? 'tela-detalhe' : ''}`}>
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
        </PaginaDeSite>
      </Notebook>
    </Quadro>
  );
}
