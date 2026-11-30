import { normalizeServerUrl, runSync, type SyncStore } from '@/services/sync-service';
import type { ObservationDetail } from '@/types/observation';

function observation(overrides: Partial<ObservationDetail> = {}): ObservationDetail {
  return {
    id: 'obs-1',
    photoUri: null,
    speciesName: 'Parus major',
    taxonId: 'gbif:9705453',
    count: 1,
    observedAt: '2026-01-01T08:00:00.000Z',
    position: { latitude: 59.3, longitude: 18, accuracyMeters: 5 },
    notes: '',
    status: 'saved',
    recordedBy: null,
    ...overrides,
  };
}

function makeStore(unsynced: ObservationDetail[], deletions: string[] = []) {
  const synced: string[] = [];
  const cleared: string[] = [];
  const store: SyncStore = {
    listUnsynced: () => unsynced,
    markSynced: (id) => synced.push(id),
    listDeletions: () => deletions,
    clearDeletion: (id) => cleared.push(id),
  };
  return { store, synced, cleared };
}

function respond(status: number): Response {
  return { ok: status >= 200 && status < 300, status } as Response;
}

function deps(store: SyncStore, fetchFn: jest.Mock) {
  return {
    serverUrl: 'http://server',
    contributorId: 'contributor-uuid',
    store,
    fetchFn: fetchFn as unknown as typeof fetch,
    buildPhotoBody: async () => 'photo-body' as unknown as BodyInit,
  };
}

describe('normalizeServerUrl', () => {
  it('trims, removes trailing slashes and rejects non-http values', () => {
    expect(normalizeServerUrl(' http://192.168.1.20:8000/ ')).toBe('http://192.168.1.20:8000');
    expect(normalizeServerUrl('https://example.org//')).toBe('https://example.org');
    expect(normalizeServerUrl('192.168.1.20')).toBeNull();
    expect(normalizeServerUrl('')).toBeNull();
    expect(normalizeServerUrl('http://')).toBeNull();
  });
});

describe('runSync', () => {
  it('uploads observation then photo, sends the contributor header and marks synced', async () => {
    const fetchFn = jest.fn().mockResolvedValue(respond(200));
    const { store, synced } = makeStore([observation({ photoUri: 'file:///p.jpg' })]);

    const result = await runSync(deps(store, fetchFn));

    expect(result).toEqual({ uploaded: 1, deleted: 0, failed: 0 });
    expect(synced).toEqual(['obs-1']);
    const [putUrl, putInit] = fetchFn.mock.calls[0];
    expect(putUrl).toBe('http://server/observations/obs-1');
    expect(putInit.method).toBe('PUT');
    expect(putInit.headers['X-Contributor-Id']).toBe('contributor-uuid');
    expect(JSON.parse(putInit.body)).toMatchObject({
      species_name: 'Parus major',
      taxon_id: 'gbif:9705453',
      latitude: 59.3,
      accuracy_m: 5,
      status: 'saved',
    });
    expect(fetchFn.mock.calls[1][0]).toBe('http://server/observations/obs-1/photo');
  });

  it('does not upload a photo for archived observations', async () => {
    const fetchFn = jest.fn().mockResolvedValue(respond(200));
    const { store } = makeStore([observation({ photoUri: 'file:///p.jpg', status: 'archived' })]);
    await runSync(deps(store, fetchFn));
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchFn.mock.calls[0][1].body).status).toBe('archived');
  });

  it('leaves an observation unsynced when the server rejects it or the photo fails', async () => {
    const rejected = jest.fn().mockResolvedValue(respond(422));
    const first = makeStore([observation()]);
    expect(await runSync(deps(first.store, rejected))).toEqual({
      uploaded: 0,
      deleted: 0,
      failed: 1,
    });
    expect(first.synced).toEqual([]);

    const photoFails = jest
      .fn()
      .mockResolvedValueOnce(respond(200))
      .mockResolvedValueOnce(respond(500));
    const second = makeStore([observation({ photoUri: 'file:///p.jpg' })]);
    expect((await runSync(deps(second.store, photoFails))).failed).toBe(1);
    expect(second.synced).toEqual([]);
  });

  it('keeps going after a network error on one observation', async () => {
    const fetchFn = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(respond(200));
    const { store, synced } = makeStore([observation({ id: 'a' }), observation({ id: 'b' })]);
    const result = await runSync(deps(store, fetchFn));
    expect(result).toEqual({ uploaded: 1, deleted: 0, failed: 1 });
    expect(synced).toEqual(['b']);
  });

  it('sends deletions first and treats 404 as done', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValueOnce(respond(204))
      .mockResolvedValueOnce(respond(404))
      .mockResolvedValueOnce(respond(500));
    const { store, cleared } = makeStore([], ['x', 'y', 'z']);
    const result = await runSync(deps(store, fetchFn));
    expect(result).toEqual({ uploaded: 0, deleted: 2, failed: 1 });
    expect(cleared).toEqual(['x', 'y']);
    expect(fetchFn.mock.calls[0][1].method).toBe('DELETE');
  });
});
