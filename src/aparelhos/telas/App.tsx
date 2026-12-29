import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { AcaoDoCelular, BarraDoCelular, Foto, ListaDoDia, TituloDoCelular } from '../pecas';
import { TEXTOS } from './app.textos';
import './app.css';

/** O caminho entre as três paradas. É desenhado num quadro de 350 × 210. */
function Mapa() {
  return (
    <svg className="tela-app-mapa" viewBox="0 0 350 210">
      <path className="tela-app-agua" d="M-10 160C70 140 90 190 170 170S290 120 370 140V220H-10Z" />
      <path className="tela-app-parque" d="M203 13h86v56h-86zM25 99h52v32H25z" />
      <path
        className="tela-app-avenida"
        d="M-10 60H360M90-10V165M185-10V170M-10 118C80 108 220 128 360 92M310-10V130"
      />
      <path className="tela-app-rua" d="M40-10V160M140-10V166M250-10V140M-10 26H360M-10 90H360" />
      <path className="tela-app-caminho" d="M40 118L90 112V60H185V112L250 110L310 100" />
      <path className="tela-app-partida" d="M31 118a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z" />
      <path
        className="tela-app-destino"
        d="M310 98c-16-20-20-28-20-38a20 20 0 0 1 40 0c0 10-4 18-20 38ZM302 60a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z"
      />
    </svg>
  );
}

/** O aplicativo da equipe na rua: as visitas do dia, com foto e assinatura. */
export function App({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-celular">
      <Celular>
        <BarraDoCelular />
        <TituloDoCelular titulo={textos.titulo} apoio={textos.resumo} />
        <Mapa />
        <ListaDoDia
          itens={[
            { nome: textos.padaria, apoio: textos.salvas, hora: '9:00', estado: 'feito' },
            { nome: textos.mercado, apoio: textos.salvas, hora: '11:30', estado: 'feito' },
            {
              nome: textos.casa,
              apoio: textos.endereco,
              hora: '15:00',
              estado: 'atual',
              numero: 3,
            },
          ]}
        />
        <span className="tela-app-registro">
          <Foto nome="foto-moveis.webp" className="tela-app-foto" />
          <span className="tela-app-assinatura">
            <svg viewBox="0 0 120 50">
              <path d="M6 34C18 6 26 8 24 26S34 42 42 20 52 14 54 28 66 34 74 22 84 20 88 30 104 28 114 18" />
            </svg>
            <small>{textos.assinatura}</small>
          </span>
        </span>
        <AcaoDoCelular icone="camera">{textos.registrar}</AcaoDoCelular>
      </Celular>
    </Quadro>
  );
}
