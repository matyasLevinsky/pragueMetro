import type { TransitLine } from '../types';
import { lineD } from './proposed/lineD';

export function getProposedLines(): TransitLine[] {
  return [lineD];
}
