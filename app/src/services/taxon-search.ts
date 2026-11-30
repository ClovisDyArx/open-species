import type { TaxonSuggestion } from '@/types/observation';

const GBIF_BACKBONE = 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c';
const GBIF_SEARCH_URL = 'https://api.gbif.org/v1/species/search';

const MAX_SUGGESTIONS = 8;
const GBIF_LANGUAGES: Record<string, string> = { en: 'eng', fr: 'fra', sv: 'swe' };

type GbifVernacularName = { vernacularName?: string; language?: string };

type GbifResult = {
  key: number;
  canonicalName?: string;
  scientificName?: string;
  vernacularNames?: GbifVernacularName[];
};

type GbifResponse = { results?: GbifResult[] };

function pickVernacularName(names: GbifVernacularName[], language: string): string | null {
  const preferred = GBIF_LANGUAGES[language] ?? 'eng';
  const match =
    names.find((name) => name.language === preferred && name.vernacularName) ??
    names.find((name) => name.language === 'eng' && name.vernacularName);
  return match?.vernacularName ?? null;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function isHybrid(name: string): boolean {
  return /\s[x×]\s|^[x×]\s/i.test(name);
}

function matchScore(result: GbifResult, scientificName: string, query: string): number {
  const candidates = [
    scientificName,
    ...(result.vernacularNames ?? []).map((n) => n.vernacularName ?? ''),
  ];
  const normalized = candidates.map(normalize);
  if (normalized.some((name) => name === query)) return 0;
  if (normalized.some((name) => name.startsWith(query))) return 1;
  if (normalized.some((name) => name.includes(query))) return 2;
  return 3;
}

export function parseSuggestions(
  response: GbifResponse,
  language: string,
  query: string = '',
): TaxonSuggestion[] {
  const normalizedQuery = normalize(query);
  const seen = new Set<string>();
  const ranked: { suggestion: TaxonSuggestion; score: number }[] = [];
  for (const result of response.results ?? []) {
    const scientificName = result.canonicalName ?? result.scientificName;
    const taxonId = `gbif:${result.key}`;
    if (!scientificName || isHybrid(scientificName) || seen.has(taxonId)) continue;
    seen.add(taxonId);
    ranked.push({
      score: matchScore(result, scientificName, normalizedQuery),
      suggestion: {
        taxonId,
        scientificName,
        vernacularName: pickVernacularName(result.vernacularNames ?? [], language),
      },
    });
  }
  return ranked
    .filter((entry) => entry.score < 3)
    .sort((left, right) => left.score - right.score)
    .slice(0, MAX_SUGGESTIONS)
    .map((entry) => entry.suggestion);
}

export async function searchTaxa(
  query: string,
  language: string,
  signal?: AbortSignal,
): Promise<TaxonSuggestion[]> {
  const params = new URLSearchParams({
    q: query,
    rank: 'SPECIES',
    status: 'ACCEPTED',
    datasetKey: GBIF_BACKBONE,
    limit: '30',
  });
  const response = await fetch(`${GBIF_SEARCH_URL}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`GBIF search failed with status ${response.status}`);
  }
  return parseSuggestions((await response.json()) as GbifResponse, language, query);
}
