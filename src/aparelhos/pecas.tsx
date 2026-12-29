// As partes que as telas dividem. Os desenhos vêm do protótipo aprovado.
import type { ReactNode } from 'react';
import './pecas.css';

/** Traços num quadro de 24 × 24: todos os que as telas do protótipo usam. */
const ICONES = {
  agenda: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M8 15h2M14 15h2',
  ajuda:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5h.01',
  ajuste: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  baixa: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  barras: 'M4 20h16M7 16v-5M12 16V6M17 16V9',
  busca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.5 16.5L21 21',
  caixa: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  caixas: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  caminhao:
    'M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  carta: 'M3 6h18v13H3zM3 7l9 7 9-7',
  cartao: 'M3 6h18v12H3zM3 10h18M7 15h4',
  casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  chave: 'M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5L15 12l-3-3z',
  codigo: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
  envia: 'M4 12l16-8-6 16-3-6.5zM11 13.5L20 4',
  escudo: 'M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-4.5',
  estrela: 'M12 4l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z',
  faisca: 'M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.5h5',
  fala: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',
  filtro: 'M4 6h16M7 12h10M10 18h4',
  folha: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5',
  fone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  foto: 'M4 7h4l2-2.5h4L16 7h4v12H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  gente: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7',
  hora: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  lido: 'M2 13l4 4 8-9M11 16l1 1 8-9',
  mais: 'M12 5v14M5 12h14',
  ok: 'M5 12.5l4.5 4.5L19 7',
  pontos: 'M5 12h.01M12 12h.01M19 12h.01',
  raio: 'M13 3L5 14h6l-1 7 8-11h-6z',
  recarregar: 'M19 9A7.5 7.5 0 0 0 5.5 7.5M5 3.5v4h4M5 15a7.5 7.5 0 0 0 13.5 1.5M19 20.5v-4h-4',
  seta: 'M9 6l6 6-6 6',
  sino: 'M6 17v-6a6 6 0 0 1 12 0v6l2 1H4zM10 21h4',
  voltar: 'M15 6l-6 6 6 6',
  wifi: 'M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M12 17.5h.01',
};
export type NomeDoIcone = keyof typeof ICONES;

export function Icone({ nome }: { nome: NomeDoIcone }) {
  return (
    <svg className="tela-icone" viewBox="0 0 24 24">
      <path d={ICONES[nome]} />
    </svg>
  );
}

interface PropsDoSelo {
  icone: NomeDoIcone;
  cor: 'cobalto' | 'laranja' | 'mostarda' | 'tinta' | 'verde';
}

/** O quadrado colorido com um ícone. */
export function Selo({ icone, cor }: PropsDoSelo) {
  return (
    <span className={`tela-selo tela-selo-${cor}`}>
      <Icone nome={icone} />
    </span>
  );
}

/** O botão da ação principal da tela. Só desenho: não é um <button>. */
export function Botao({ children }: { children: ReactNode }) {
  return <span className="tela-botao">{children}</span>;
}

interface PropsDaEtiqueta {
  cor: 'cobalto' | 'laranja' | 'mostarda' | 'neutra' | 'verde';
  children: ReactNode;
}

/** O estado de um item, como "Comprar". */
export function Etiqueta({ cor, children }: PropsDaEtiqueta) {
  return <span className={`tela-etiqueta tela-etiqueta-${cor}`}>{children}</span>;
}

interface PropsDoItem {
  icone: NomeDoIcone;
  cor: PropsDoSelo['cor'];
  nome: string;
  apoio: string;
  etiqueta: { texto: string; cor: PropsDaEtiqueta['cor'] };
  /** A classe da tela que muda este item, como a cor do selo. */
  className?: string;
}

/** Um item de uma lista num cartão: o selo, o nome com o apoio e a etiqueta no fim da linha. */
export function ItemDaLista({ icone, cor, nome, apoio, etiqueta, className = '' }: PropsDoItem) {
  return (
    <span className={`tela-item ${className}`}>
      <Selo icone={icone} cor={cor} />
      <span>
        <b>{nome}</b>
        <small>{apoio}</small>
      </span>
      <Etiqueta cor={etiqueta.cor}>{etiqueta.texto}</Etiqueta>
    </span>
  );
}

interface PropsDaCabeca {
  titulo: string;
  apoio: string;
  acao: string;
  /** O ícone da ação. */
  icone?: NomeDoIcone;
  /** O campo de busca, que some na tela pequena. */
  busca?: { texto: string; atalho: string };
}

/** O alto de uma tela de notebook: o título, a busca, os avisos e a ação. */
export function Cabeca({ titulo, apoio, acao, icone = 'mais', busca }: PropsDaCabeca) {
  return (
    <span className="tela-cabeca">
      <span className="tela-cabeca-texto">
        <b>{titulo}</b>
        <span>{apoio}</span>
      </span>
      {busca && (
        <span className="tela-detalhe tela-busca">
          <Icone nome="busca" />
          {busca.texto}
          <span className="tela-busca-atalho">{busca.atalho}</span>
        </span>
      )}
      <span className="tela-avisos">
        <Icone nome="sino" />
      </span>
      <Botao>
        <Icone nome={icone} />
        {acao}
      </Botao>
    </span>
  );
}

interface PropsDaMarca {
  nome: string;
  icone: NomeDoIcone;
  cor: PropsDoSelo['cor'];
}

/** O nome da empresa da tela, com o símbolo dela. */
export function Marca({ nome, icone, cor }: PropsDaMarca) {
  return (
    <span className="tela-marca">
      <Selo icone={icone} cor={cor} />
      {nome}
    </span>
  );
}

interface PropsDaInicial {
  nome: string;
  cor: 'areia' | 'azul' | 'lilas' | 'mostarda' | 'rosa' | 'verde';
}

/** O círculo com a inicial do nome, que é desenhada pelo CSS e não conta como texto. */
export function Inicial({ nome, cor }: PropsDaInicial) {
  return <span className={`tela-inicial tela-inicial-${cor}`} data-inicial={nome.charAt(0)} />;
}

interface PropsDaPessoa extends PropsDaInicial {
  apoio: string;
}

/** Uma pessoa ou empresa numa lista, com a inicial no círculo. */
export function Pessoa({ nome, apoio, cor }: PropsDaPessoa) {
  return (
    <span className="tela-pessoa">
      <Inicial nome={nome} cor={cor} />
      <span>
        <b>{nome}</b>
        <small>{apoio}</small>
      </span>
    </span>
  );
}

interface PropsDoMenu {
  marca: PropsDaMarca;
  itens: { icone: NomeDoIcone; nome: string; quantos?: number }[];
  /** O nome do item aberto. */
  atual: string;
  usuario: { nome: string; papel: string };
}

/** O menu do lado de uma tela de notebook, que some na tela pequena. */
export function Menu({ marca, itens, atual, usuario }: PropsDoMenu) {
  return (
    <span className="tela-detalhe tela-menu">
      <Marca {...marca} />
      <span className="tela-menu-itens">
        {itens.map(({ icone, nome, quantos }) => (
          <span key={nome} className={nome === atual ? 'tela-menu-atual' : undefined}>
            <Icone nome={icone} />
            {nome}
            {quantos !== undefined && <small>{quantos}</small>}
          </span>
        ))}
      </span>
      <span className="tela-menu-usuario">
        <Pessoa nome={usuario.nome} apoio={usuario.papel} cor="azul" />
        <Icone nome="pontos" />
      </span>
    </span>
  );
}

/** A linha de uma série num quadro de 110 × 38: o maior valor no alto, e o menor embaixo. */
function tracar(serie: number[]) {
  const [menor, maior] = [Math.min(...serie), Math.max(...serie)];
  const pontos = serie.map((valor, i) => {
    const x = (i * 110) / (serie.length - 1);
    const y = 32 - ((valor - menor) / (maior - menor || 1)) * 28;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${pontos.join('L')}`;
}

export interface DadosDoIndicador {
  nome: string;
  valor: string;
  apoio: string;
  /** O apoio conta uma melhora, e fica verde. */
  melhora?: boolean;
  cor: 'cobalto' | 'laranja' | 'mostarda' | 'verde';
  serie: number[];
}

/** Os três números do alto de uma tela. O terceiro some na tela pequena. */
export function Indicadores({ itens }: { itens: DadosDoIndicador[] }) {
  return (
    <span className="tela-indicadores">
      {itens.map(({ nome, valor, apoio, melhora, cor, serie }, i) => (
        <span key={nome} className={`tela-cartao ${i === 2 ? 'tela-detalhe' : ''}`}>
          <small>{nome}</small>
          <b>{valor}</b>
          <span className={melhora ? 'tela-melhora' : undefined}>{apoio}</span>
          <svg className={`tela-serie tela-serie-${cor}`} viewBox="0 -2 110 40">
            <path className="tela-serie-area" d={`${tracar(serie)}V38H0Z`} />
            <path className="tela-serie-linha" d={tracar(serie)} />
          </svg>
        </span>
      ))}
    </span>
  );
}

/** A hora, a rede e a bateria, no alto de toda tela de celular. */
export function BarraDoCelular() {
  return (
    <span className="tela-barra">
      <b>9:41</b>
      <span className="tela-barra-rede">
        <Icone nome="wifi" />
        <span className="tela-bateria" />
      </span>
    </span>
  );
}

interface PropsDaFoto {
  /** Um arquivo de public/telas/. */
  nome: `foto-${string}.webp`;
  /** A classe com a largura e a altura: sem elas, a foto empurraria a tela ao chegar. */
  className: string;
}

/** Uma foto de exemplo, que o navegador só busca perto da tela. */
export function Foto({ nome, className }: PropsDaFoto) {
  return (
    <img
      className={`tela-foto ${className}`}
      src={`/telas/${nome}`}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

interface PropsDaConversa {
  selo: ReactNode;
  empresa: string;
  situacao: string;
  dia: string;
  /** O convite no campo de escrever. */
  mensagem: string;
  children: ReactNode;
}

/** Uma conversa no celular inteiro: com quem, as falas do dia e o campo de escrever. */
export function Conversa({ selo, empresa, situacao, dia, mensagem, children }: PropsDaConversa) {
  return (
    <span className="tela-conversa">
      <BarraDoCelular />
      <span className="tela-conversa-cabeca">
        <Icone nome="voltar" />
        {selo}
        <span className="tela-conversa-nome">
          <b>{empresa}</b>
          <small>{situacao}</small>
        </span>
        <Icone nome="fone" />
      </span>
      <span className="tela-conversa-falas">
        <span className="tela-conversa-dia">{dia}</span>
        {children}
      </span>
      <span className="tela-conversa-escrever">
        <span>
          <Icone nome="mais" />
          {mensagem}
        </span>
        <b>
          <Icone nome="envia" />
        </b>
      </span>
    </span>
  );
}

interface PropsDaFala {
  hora: string;
  children: ReactNode;
}

/** O que o cliente da empresa escreve, com a marca de lido. */
export function FalaDoCliente({ hora, children }: PropsDaFala) {
  return (
    <span className="tela-conversa-fala tela-conversa-cliente">
      {children}
      <small>
        {hora}
        <Icone nome="lido" />
      </small>
    </span>
  );
}

export function FalaDaEmpresa({ hora, children }: PropsDaFala) {
  return (
    <span className="tela-conversa-fala tela-conversa-empresa">
      {children}
      <small>{hora}</small>
    </span>
  );
}

interface PropsDaPagina {
  /** Uma <Marca>, ou um desenho no lugar dela. */
  marca: ReactNode;
  menu: readonly string[];
  contato: string;
  titulo: string;
  apoio: string;
  acao: string;
  /** Uma <Foto> com a classe tela-pagina-foto, atrás do texto, ou um desenho ao lado dele. */
  imagem: ReactNode;
  /** Os cartões que sobem por cima do destaque: três em linha, e o terceiro é um detalhe, que some na tela pequena. */
  children: ReactNode;
}

/** O começo da página de um site: o menu, o destaque e os cartões. */
export function PaginaDeSite(props: PropsDaPagina) {
  return (
    <span className="tela-pagina">
      <span className="tela-pagina-topo">
        {props.marca}
        <span className="tela-detalhe tela-pagina-menu">
          {props.menu.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </span>
        <Botao>{props.contato}</Botao>
      </span>
      <span className="tela-pagina-destaque">
        <span className="tela-pagina-chamada">
          <b>{props.titulo}</b>
          <span className="tela-pagina-apoio">{props.apoio}</span>
          <Botao>{props.acao}</Botao>
        </span>
        {props.imagem}
      </span>
      <span className="tela-pagina-cartoes">{props.children}</span>
    </span>
  );
}

/** O nome da tela num aplicativo de celular. */
export function TituloDoCelular({ titulo, apoio }: { titulo: string; apoio: string }) {
  return (
    <span className="tela-titulo-do-celular">
      <b>{titulo}</b>
      <small>{apoio}</small>
    </span>
  );
}

/** O feito tem o certo; o atual, o contorno; o que espera, o círculo vazio. */
type ItemDoDia = {
  nome: string;
  apoio: string;
  hora?: string;
} & (
  | {
      estado: 'atual';
      /** O número da parada, no círculo. */
      numero?: number;
    }
  | { estado: 'espera' | 'feito'; numero?: never }
);

/** O que há para fazer no dia, num aplicativo de celular. */
export function ListaDoDia({ itens }: { itens: ItemDoDia[] }) {
  return (
    <span className="tela-lista-do-dia">
      {itens.map(({ nome, apoio, hora, estado, numero }) => (
        <span key={nome} className={`tela-item-${estado}`}>
          <span className={`tela-item-marca ${numero ? 'tela-item-numero' : ''}`}>
            {estado === 'feito' ? <Icone nome="ok" /> : numero}
          </span>
          <span>
            <b>{nome}</b>
            <small>{apoio}</small>
          </span>
          {hora && <b className="tela-item-hora">{hora}</b>}
        </span>
      ))}
    </span>
  );
}

/** O botão largo, preso embaixo de um aplicativo de celular. */
export function AcaoDoCelular({ icone, children }: { icone: NomeDoIcone; children: ReactNode }) {
  return (
    <span className="tela-acao-do-celular">
      <Icone nome={icone} />
      {children}
    </span>
  );
}
