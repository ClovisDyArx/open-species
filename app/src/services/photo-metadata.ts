import type { Position } from '@/types/observation';

export type PhotoMetadata = {
  observedAt: Date | null;
  position: Position | null;
};

type Exif = Record<string, unknown>;

function parseRational(part: string): number | null {
  const [numerator, denominator] = part.trim().split('/');
  const top = Number(numerator);
  const bottom = denominator === undefined ? 1 : Number(denominator);
  return Number.isFinite(top) && Number.isFinite(bottom) && bottom !== 0 ? top / bottom : null;
}

function toDegrees(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const parts =
    typeof value === 'string'
      ? value.split(',')
      : Array.isArray(value)
        ? value.map((entry) => String(entry))
        : null;
  if (parts === null || parts.length === 0) return null;
  const numbers = parts.map(parseRational);
  if (numbers.some((entry) => entry === null)) return null;
  const [degrees, minutes = 0, seconds = 0] = numbers as number[];
  return Math.abs(degrees) + minutes / 60 + seconds / 3600;
}

function applyReference(value: number, reference: unknown, negative: string): number {
  const isNegative = typeof reference === 'string' && reference.toUpperCase().startsWith(negative);
  return isNegative ? -Math.abs(value) : value;
}

function readCoordinate(
  source: Exif,
  keys: string[],
  referenceKeys: string[],
  negative: string,
): number | null {
  const valueKey = keys.find((key) => source[key] !== undefined);
  if (valueKey === undefined) return null;
  const degrees = toDegrees(source[valueKey]);
  if (degrees === null) return null;
  const referenceKey = referenceKeys.find((key) => source[key] !== undefined);
  return applyReference(degrees, referenceKey ? source[referenceKey] : undefined, negative);
}

function readPosition(exif: Exif): Position | null {
  const nested = exif['{GPS}'];
  const sources: Exif[] = [exif];
  if (typeof nested === 'object' && nested !== null) sources.push(nested as Exif);

  for (const source of sources) {
    const latitude = readCoordinate(
      source,
      ['GPSLatitude', 'Latitude'],
      ['GPSLatitudeRef', 'LatitudeRef'],
      'S',
    );
    const longitude = readCoordinate(
      source,
      ['GPSLongitude', 'Longitude'],
      ['GPSLongitudeRef', 'LongitudeRef'],
      'W',
    );
    if (
      latitude !== null &&
      longitude !== null &&
      Math.abs(latitude) <= 90 &&
      Math.abs(longitude) <= 180 &&
      !(latitude === 0 && longitude === 0)
    ) {
      return { latitude, longitude, accuracyMeters: null };
    }
  }
  return null;
}

function readDate(exif: Exif): Date | null {
  const raw = ['DateTimeOriginal', 'DateTimeDigitized', 'DateTime']
    .map((key) => exif[key])
    .find((value) => typeof value === 'string');
  if (typeof raw !== 'string') return null;
  const match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(raw);
  if (match === null) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute, second);
  const isValid =
    year > 1990 &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
  return isValid && date.getTime() <= Date.now() + 5 * 60 * 1000 ? date : null;
}

export function extractPhotoMetadata(exif: Exif | null): PhotoMetadata {
  if (exif === null) return { observedAt: null, position: null };
  return { observedAt: readDate(exif), position: readPosition(exif) };
}
