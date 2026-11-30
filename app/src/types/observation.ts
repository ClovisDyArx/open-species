export type ObservationSummary = {
  id: string;
  photoUri: string | null;
  speciesName: string | null;
  observedAt: string;
};

export type Position = {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
};

export type ObservationDraft = {
  photoUri: string | null;
  speciesName: string;
  count: string;
  observedAt: Date;
  position: Position | null;
  notes: string;
};

export type ObservationStatus = 'draft' | 'saved' | 'archived';

export type ObservationDetail = {
  id: string;
  photoUri: string | null;
  speciesName: string | null;
  count: number;
  observedAt: string;
  position: Position;
  notes: string;
  status: ObservationStatus;
  recordedBy: string | null;
};
