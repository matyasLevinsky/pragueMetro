export type TransitMode = 'subway' | 'light_metro' | 'light_rail' | 'tram';
export type LineStatus = 'existing' | 'proposed' | 'under_construction' | 'alternative';

export interface TransitLine {
  ref: string;
  name: string;
  color: string;
  mode: TransitMode;
  status: LineStatus;
  segments: [number, number][][]; // arrays of [lat, lon] pairs
  stops?: MetroStop[];            // optional pre-defined stops (for proposed lines)
}

export interface MetroStop {
  pos: [number, number]; // [lat, lon]
  name: string;
}
