import type { ComponentType } from 'react';
import type { Idioma } from '../../textos/tipos';
import { App } from './App';
import { Atendimento } from './Atendimento';
import { Auto } from './Auto';
import { Cafe } from './Cafe';
import { Cliente } from './Cliente';
import { Entrar } from './Entrar';
import { Ia } from './Ia';
import { Oficina } from './Oficina';
import { Pousada } from './Pousada';
import { Producao } from './Producao';
import { Pronto } from './Pronto';
import { Robo } from './Robo';
import { Saas } from './Saas';
import { Segue } from './Segue';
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
  oficina: Oficina,
  pousada: Pousada,
  producao: Producao,
  pronto: Pronto,
  robo: Robo,
  saas: Saas,
  segue: Segue,
  suporte: Suporte,
} satisfies Record<string, ComponentType<{ idioma: Idioma }>>;

export type NomeDaTela = keyof typeof TELAS;
