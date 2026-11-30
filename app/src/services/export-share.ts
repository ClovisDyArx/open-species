import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { listObservationDetails } from '@/repositories/observation-repository';
import { toCsv, toGeoJson } from '@/services/export-service';

export type ExportFormat = 'csv' | 'geojson';

const FORMATS = {
  csv: { fileName: 'open-species.csv', mimeType: 'text/csv', build: toCsv },
  geojson: {
    fileName: 'open-species.geojson',
    mimeType: 'application/geo+json',
    build: toGeoJson,
  },
} as const;

export async function exportAndShare(format: ExportFormat): Promise<void> {
  const { fileName, mimeType, build } = FORMATS[format];
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  file.write(build(listObservationDetails()));
  await shareAsync(file.uri, { mimeType });
}
