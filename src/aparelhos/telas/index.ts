import type { ComponentType } from 'react';
import type { Idioma } from '../../textos/tipos';
import { Atendimento } from './Atendimento';
import { Auto } from './Auto';
import { Cafe } from './Cafe';
import { Ia } from './Ia';
import { Integra } from './Integra';
import { Painel } from './Painel';
import { Pronto } from './Pronto';
import { Robo } from './Robo';
import { Segue } from './Segue';
import { Sistema } from './Sistema';
import { Site } from './Site';
import { Suporte } from './Suporte';

/** As telas prontas, em ordem alfabética. O nome é o do arquivo .textos.ts da tela. */
export const TELAS = {
  atendimento: Atendimento,
  auto: Auto,
  cafe: Cafe,
  ia: Ia,
  integra: Integra,
  painel: Painel,
  pronto: Pronto,
  robo: Robo,
  segue: Segue,
  sistema: Sistema,
  site: Site,
  suporte: Suporte,
} satisfies Record<string, ComponentType<{ idioma: Idioma }>>;

export type NomeDaTela = keyof typeof TELAS;
