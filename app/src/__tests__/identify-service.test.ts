import { identifyPhoto } from '@/services/identify-service';

function response(status: number, body: unknown = []): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function run(fetchFn: jest.Mock) {
  return identifyPhoto({
    serverUrl: 'http://server',
    contributorId: 'contributor-uuid',
    photoBody: 'photo' as unknown as BodyInit,
    fetchFn: fetchFn as unknown as typeof fetch,
  });
}

describe('identifyPhoto', () => {
  it('posts the photo with the contributor header and maps the suggestions', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(
        response(200, [{ taxon_id: 'gbif:9705453', scientific_name: 'Parus major', score: 0.77 }]),
      );
    const outcome = await run(fetchFn);

    expect(outcome).toEqual({
      status: 'ok',
      suggestions: [
        {
          taxonId: 'gbif:9705453',
          scientificName: 'Parus major',
          vernacularName: null,
          score: 0.77,
        },
      ],
    });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('http://server/identify?top_k=5');
    expect(init.method).toBe('POST');
    expect(init.headers['X-Contributor-Id']).toBe('contributor-uuid');
  });

  it('ignores malformed entries', async () => {
    const outcome = await run(
      jest.fn().mockResolvedValue(response(200, [{ taxon_id: 1 }, null, 'x', { score: 1 }])),
    );
    expect(outcome).toEqual({ status: 'ok', suggestions: [] });
  });

  it('maps rejections, server errors and network failures', async () => {
    expect(await run(jest.fn().mockResolvedValue(response(422)))).toEqual({ status: 'rejected' });
    expect(await run(jest.fn().mockResolvedValue(response(413)))).toEqual({ status: 'rejected' });
    expect(await run(jest.fn().mockResolvedValue(response(503)))).toEqual({
      status: 'unavailable',
    });
    expect(await run(jest.fn().mockRejectedValue(new Error('offline')))).toEqual({
      status: 'unavailable',
    });
  });
});
