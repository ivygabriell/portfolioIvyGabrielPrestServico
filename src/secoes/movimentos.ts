// O que se move depois da abertura: um arquivo só, que o src/movimento/depois.ts pede. Cada seção põe
// aqui o que o componente dela liga com o quandoChegar, e não importa esse código em outro lugar.
export { quandoCalma } from '../movimento/calma';
export { blocosEmSequencia } from '../movimento/entrada';
export { letrasQueGiram, logoQueSobe, tituloQueSobe } from '../movimento/letras';
export { trazerPlaca } from './chamada-final/placa';
export {
  acompanharPermissao as acompanharComo,
  prenderNaRolagem as prenderComo,
} from './como-funciona/rolar';
export { ligarBot as ligarDuvidas, subirPalavras } from './duvidas/movimento';
export { ligarCena as ligarIa } from './ia/cena';
export { ligarFluxos } from './servicos/fluxos';
export { ligarServicos } from './servicos/movimento';
export { ligarCena as ligarMedida } from './sob-medida/cena';
export { fotoQueSobe } from './sobre-mim/foto-que-sobe';
export { animarEtapas } from './sobre-mim/passagem';
export { ligarBot as ligarTrabalhos } from './trabalhos/movimento';
