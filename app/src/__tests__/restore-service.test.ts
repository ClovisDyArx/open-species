import { runRestore, type RestoredObservation } from '@/services/restore-service';

function remote(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    species_name: 'Parus major',
    taxon_id: 'gbif:9705453',
    count: 2,
    observed_at: '2026-01-01T08:30:00Z',
    latitude: 59.3,
    longitude: 18.0,
    accuracy_m: 5,
    notes: '',
    recorded_by: null,
    status: 'saved',
    photo_url: `/observations/${id}/photo`,
    ...overrides,
  };
}

function makeFetch(pages: unknown[][]): typeof fetch {
  let call = 0;
  return (async () => {
    const body = pages[call++] ?? [];
    return { ok: true, status: 200, json: async () => body } as Response;
  }) as typeof fetch;
}

function setup(known: string[] = []) {
  const inserted: RestoredObservation[] = [];
  return {
    inserted,
    store: {
      isKnown: (id: string) => known.includes(id),
      insert: (observation: RestoredObservation) => inserted.push(observation),
    },
  };
}

describe('runRestore', () => {
  it('inserts unknown observations with their downloaded photo and skips known ones', async () => {
    const { inserted, store } = setup(['b']);
    const result = await runRestore({
      serverUrl: 'http://s',
      contributorId: 'c',
      store,
      fetchFn: makeFetch([[remote('a'), remote('b')]]),
      downloadPhoto: async (url) => `file:///${url.split('/').slice(-2)[0]}.jpg`,
    });
    expect(result).toEqual({ restored: 1, skipped: 1, failed: 0 });
    expect(inserted[0]).toMatchObject({ id: 'a', photoUri: 'file:///a.jpg', status: 'saved' });
  });

  it('does not download photos of archived observations', async () => {
    const { inserted, store } = setup();
    await runRestore({
      serverUrl: 'http://s',
      contributorId: 'c',
      store,
      fetchFn: makeFetch([[remote('a', { status: 'archived' })]]),
      downloadPhoto: async () => {
        throw new Error('should not download');
      },
    });
    expect(inserted[0]).toMatchObject({ status: 'archived', photoUri: null });
  });

  it('walks every page and counts malformed entries as failures', async () => {
    const { inserted, store } = setup();
    const result = await runRestore({
      serverUrl: 'http://s',
      contributorId: 'c',
      store,
      fetchFn: makeFetch([[remote('a'), null], [remote('c')]]),
      downloadPhoto: async () => null,
      pageSize: 2,
    });
    expect(result).toEqual({ restored: 2, skipped: 0, failed: 1 });
    expect(inserted.map((item) => item.id)).toEqual(['a', 'c']);
  });

  it('throws when the server refuses', async () => {
    const { store } = setup();
    await expect(
      runRestore({
        serverUrl: 'http://s',
        contributorId: 'c',
        store,
        fetchFn: (async () => ({ ok: false, status: 400 }) as Response) as typeof fetch,
        downloadPhoto: async () => null,
      }),
    ).rejects.toThrow();
  });
});
