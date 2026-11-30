import { extractPhotoMetadata } from '@/services/photo-metadata';

describe('extractPhotoMetadata', () => {
  it('returns nothing without exif', () => {
    expect(extractPhotoMetadata(null)).toEqual({ observedAt: null, position: null });
  });

  it('reads decimal Android coordinates and the original date as local time', () => {
    const result = extractPhotoMetadata({
      GPSLatitude: 59.3293,
      GPSLatitudeRef: 'N',
      GPSLongitude: 18.0686,
      GPSLongitudeRef: 'E',
      DateTimeOriginal: '2026:11:20 09:12:33',
    });
    expect(result.position).toEqual({
      latitude: 59.3293,
      longitude: 18.0686,
      accuracyMeters: null,
    });
    expect(result.observedAt?.getHours()).toBe(9);
    expect(result.observedAt?.getMinutes()).toBe(12);
    expect(result.observedAt?.getDate()).toBe(20);
  });

  it('applies south and west references to rational strings', () => {
    const { position } = extractPhotoMetadata({
      GPSLatitude: '33/1,51/1,2160/100',
      GPSLatitudeRef: 'S',
      GPSLongitude: '151/1,12/1,0/1',
      GPSLongitudeRef: 'W',
    });
    expect(position?.latitude).toBeCloseTo(-33.856, 3);
    expect(position?.longitude).toBeCloseTo(-151.2, 3);
  });

  it('reads the nested iOS GPS dictionary and degree arrays', () => {
    expect(
      extractPhotoMetadata({
        '{GPS}': { Latitude: 48.85, LatitudeRef: 'N', Longitude: 2.35, LongitudeRef: 'E' },
      }).position,
    ).toEqual({ latitude: 48.85, longitude: 2.35, accuracyMeters: null });
    const { position } = extractPhotoMetadata({
      GPSLatitude: [59, 19, 45],
      GPSLongitude: [18, 4, 7],
    });
    expect(position?.latitude).toBeCloseTo(59.3292, 3);
  });

  it('rejects null island, out-of-range values, invalid and future dates', () => {
    expect(extractPhotoMetadata({ GPSLatitude: 0, GPSLongitude: 0 }).position).toBeNull();
    expect(extractPhotoMetadata({ GPSLatitude: 95, GPSLongitude: 10 }).position).toBeNull();
    expect(extractPhotoMetadata({ DateTimeOriginal: '0000:00:00 00:00:00' }).observedAt).toBeNull();
    expect(extractPhotoMetadata({ DateTimeOriginal: '2999:01:01 00:00:00' }).observedAt).toBeNull();
    expect(extractPhotoMetadata({ DateTimeOriginal: '2026:02:31 10:00:00' }).observedAt).toBeNull();
  });
});
