import type { ComponentType } from 'react';
import type { Idioma } from '../../textos/tipos';
import { App } from './App';
import { Atendimento } from './Atendimento';
import { Auto } from './Auto';
import { Cafe } from './Cafe';
import { Cliente } from './Cliente';
import { Entrar } from './Entrar';
import { Ia } from './Ia';
import { Integra } from './Integra';
import { Melhora } from './Melhora';
import { Oficina } from './Oficina';
import { Painel } from './Painel';
import { Pizza } from './Pizza';
import { Pousada } from './Pousada';
import { Producao } from './Producao';
import { Pronto } from './Pronto';
import { Robo } from './Robo';
import { Rotina } from './Rotina';
import { Saas } from './Saas';
import { Segue } from './Segue';
import { Sistema } from './Sistema';
import { Site } from './Site';
import { Suporte } from './Suporte';

/** As telas prontas, em ordem alfabética. O nome é o do arquivo .textos.ts da tela. */
export const TELAS = {
  app: App,
  atendimento: Atendimento,
  auto: Auto,
  cafe: Cafe,
  cliente: Cliente,
  entrar: Entrar,
  ia: Ia,
  integra: Integra,
  melhora: Melhora,
  oficina: Oficina,
  painel: Painel,
  pizza: Pizza,
  pousada: Pousada,
  producao: Producao,
  pronto: Pronto,
  robo: Robo,
  rotina: Rotina,
  saas: Saas,
  segue: Segue,
  sistema: Sistema,
  site: Site,
  suporte: Suporte,
} satisfies Record<string, ComponentType<{ idioma: Idioma }>>;

export type NomeDaTela = keyof typeof TELAS;
