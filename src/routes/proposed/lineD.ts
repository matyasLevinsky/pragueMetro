import type { TransitLine } from '../../types';

// Approximate alignment: Náměstí Míru → Náměstí Bratří Synků → Pankrác →
// Olbrachtova → Nádraží Krč → Nemocnice Krč → Nové Dvory → Písnice
const coordinates: [number, number][] = [
  [50.07513, 14.43713],
  [50.06640, 14.44183],
  [50.05941, 14.43523],
  [50.04890, 14.43356],
  [50.03950, 14.43602],
  [50.03370, 14.43874],
  [50.02345, 14.43952],
  [50.01302, 14.44041],
];

export const lineD: TransitLine = {
  ref: 'D',
  name: 'Metro linka D',
  color: '#1570EF',
  mode: 'subway',
  status: 'under_construction',
  segments: [coordinates],
};
