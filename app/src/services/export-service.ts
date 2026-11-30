import type { ObservationDetail } from '@/types/observation';

const CSV_COLUMNS = [
  'occurrenceID',
  'basisOfRecord',
  'scientificName',
  'taxonID',
  'individualCount',
  'eventDate',
  'decimalLatitude',
  'decimalLongitude',
  'coordinateUncertaintyInMeters',
  'occurrenceRemarks',
  'recordedBy',
] as const;

function toRecord(observation: ObservationDetail): Record<(typeof CSV_COLUMNS)[number], string> {
  return {
    occurrenceID: observation.id,
    basisOfRecord: 'HumanObservation',
    scientificName: observation.speciesName ?? '',
    taxonID: observation.taxonId ?? '',
    individualCount: String(observation.count),
    eventDate: observation.observedAt,
    decimalLatitude: String(observation.position.latitude),
    decimalLongitude: String(observation.position.longitude),
    coordinateUncertaintyInMeters: observation.position.accuracyMeters?.toString() ?? '',
    occurrenceRemarks: observation.notes,
    recordedBy: observation.recordedBy ?? '',
  };
}

function escapeCsv(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(observations: ObservationDetail[]): string {
  const rows = observations.map((observation) => {
    const record = toRecord(observation);
    return CSV_COLUMNS.map((column) => escapeCsv(record[column])).join(',');
  });
  return [CSV_COLUMNS.join(','), ...rows].join('\n') + '\n';
}

export function toGeoJson(observations: ObservationDetail[]): string {
  return JSON.stringify(
    {
      type: 'FeatureCollection',
      features: observations.map((observation) => {
        const { decimalLatitude, decimalLongitude, ...properties } = toRecord(observation);
        return {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [Number(decimalLongitude), Number(decimalLatitude)],
          },
          properties,
        };
      }),
    },
    null,
    2,
  );
}
