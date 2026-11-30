import type { AiSuggestion } from '@/types/observation';

export type IdentifyDependencies = {
  serverUrl: string;
  contributorId: string;
  photoBody: BodyInit;
  fetchFn: typeof fetch;
  timeoutMs?: number;
};

export type IdentifyOutcome =
  { status: 'ok'; suggestions: AiSuggestion[] } | { status: 'rejected' | 'unavailable' };

type ServerSuggestion = { taxon_id?: unknown; scientific_name?: unknown; score?: unknown };

function parseSuggestions(items: unknown): AiSuggestion[] {
  if (!Array.isArray(items)) return [];
  return (items as (ServerSuggestion | null)[]).flatMap((item) =>
    typeof item === 'object' &&
    item !== null &&
    typeof item.taxon_id === 'string' &&
    typeof item.scientific_name === 'string' &&
    typeof item.score === 'number'
      ? [
          {
            taxonId: item.taxon_id,
            scientificName: item.scientific_name,
            vernacularName: null,
            score: item.score,
          },
        ]
      : [],
  );
}

export async function identifyPhoto(deps: IdentifyDependencies): Promise<IdentifyOutcome> {
  const { serverUrl, contributorId, photoBody, fetchFn, timeoutMs = 30000 } = deps;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn(`${serverUrl}/identify?top_k=5`, {
      method: 'POST',
      headers: { 'X-Contributor-Id': contributorId },
      body: photoBody,
      signal: controller.signal,
    });
    if (response.status === 413 || response.status === 422) return { status: 'rejected' };
    if (!response.ok) return { status: 'unavailable' };
    return { status: 'ok', suggestions: parseSuggestions(await response.json()) };
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}
