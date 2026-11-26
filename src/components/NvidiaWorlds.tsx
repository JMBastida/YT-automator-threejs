import React from 'react';
import { NvidiaWorldsPart1, type WorldProps } from './NvidiaWorldsPart1';
import { NvidiaWorldsPart2 } from './NvidiaWorldsPart2';
import { NvidiaWorldsPart3 } from './NvidiaWorldsPart3';

export type { WorldProps };

const PART1_KINDS = new Set([
  'world-price-cliff',
  'world-valuation-scale',
  'world-four-layers',
  'world-helm-handoff',
  'world-founder-void',
  'world-supply-radar',
  'world-gap-columns',
  'world-neocloud-orbit',
  'world-cycle-storm',
]);

const PART3_KINDS = new Set([
  'world-comeback-surge',
  'world-market-shockwave',
  'world-ecosystem-web',
  'world-upstream-pipeline',
  'world-vera-rubin-10x',
  'world-neocloud-flywheel',
  'world-labs-and-rivals',
  'world-keystone-arch',
]);

export const NvidiaWorld: React.FC<WorldProps> = (props) => {
  if (PART1_KINDS.has(props.kind)) {
    return <NvidiaWorldsPart1 {...props} />;
  }
  if (PART3_KINDS.has(props.kind)) {
    return <NvidiaWorldsPart3 {...props} />;
  }
  return <NvidiaWorldsPart2 {...props} />;
};
