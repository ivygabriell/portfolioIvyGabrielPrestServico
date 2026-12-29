import type { ComponentType } from 'react';
import type { Idioma } from '../../textos/tipos';
import { Atendimento } from './Atendimento';
import { Ia } from './Ia';
import { Integra } from './Integra';
import { Painel } from './Painel';
import { Pronto } from './Pronto';
import { Robo } from './Robo';
import { Sistema } from './Sistema';
import { Site } from './Site';

/** As telas prontas, em ordem alfabética. O nome é o do arquivo .textos.ts da tela. */
export const TELAS = {
  atendimento: Atendimento,
  ia: Ia,
  integra: Integra,
  painel: Painel,
  pronto: Pronto,
  robo: Robo,
  sistema: Sistema,
  site: Site,
} satisfies Record<string, ComponentType<{ idioma: Idioma }>>;

export type NomeDaTela = keyof typeof TELAS;
