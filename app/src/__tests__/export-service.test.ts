import { toCsv, toGeoJson } from '@/services/export-service';
import type { ObservationDetail } from '@/types/observation';

const observation: ObservationDetail = {
  id: 'abc',
  photoUri: null,
  speciesName: 'Parus "major", L.',
  taxonId: 'gbif:9705453',
  count: 2,
  observedAt: '2026-01-01T08:00:00.000Z',
  position: { latitude: 59.3, longitude: 18, accuracyMeters: null },
  notes: 'line 1\nline 2',
  status: 'saved',
  recordedBy: null,
};

describe('toCsv', () => {
  it('writes a Darwin Core header and escapes quotes, commas and newlines', () => {
    const lines = toCsv([observation]).split('\n');
    expect(lines[0]).toBe(
      'occurrenceID,basisOfRecord,scientificName,taxonID,individualCount,eventDate,decimalLatitude,decimalLongitude,coordinateUncertaintyInMeters,occurrenceRemarks,recordedBy',
    );
    expect(lines[1]).toBe(
      'abc,HumanObservation,"Parus ""major"", L.",gbif:9705453,2,2026-01-01T08:00:00.000Z,59.3,18,,"line 1',
    );
    expect(lines[2]).toBe('line 2",');
  });

  it('only writes the header when there are no observations', () => {
    expect(toCsv([]).trim().split('\n')).toHaveLength(1);
  });
});

describe('toGeoJson', () => {
  it('puts longitude before latitude and keeps the rest as properties', () => {
    const collection = JSON.parse(toGeoJson([observation]));
    const feature = collection.features[0];
    expect(collection.type).toBe('FeatureCollection');
    expect(feature.geometry).toEqual({ type: 'Point', coordinates: [18, 59.3] });
    expect(feature.properties.taxonID).toBe('gbif:9705453');
    expect(feature.properties.decimalLatitude).toBeUndefined();
  });
});
