import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { searchTaxa } from '@/services/taxon-search';
import type { TaxonSuggestion } from '@/types/observation';

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 350;

export type TaxonSearch = {
  suggestions: TaxonSuggestion[];
  isSearching: boolean;
  failed: boolean;
};

type SearchState = { query: string; suggestions: TaxonSuggestion[]; failed: boolean };

export function useTaxonSearch(query: string, enabled: boolean): TaxonSearch {
  const { i18n } = useTranslation();
  const trimmed = query.trim();
  const active = enabled && trimmed.length >= MIN_QUERY_LENGTH;
  const [state, setState] = useState<SearchState>({ query: '', suggestions: [], failed: false });

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const suggestions = await searchTaxa(trimmed, i18n.language, controller.signal);
        setState({ query: trimmed, suggestions, failed: false });
      } catch {
        if (!controller.signal.aborted) {
          setState({ query: trimmed, suggestions: [], failed: true });
        }
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, trimmed, i18n.language]);

  const isCurrent = active && state.query === trimmed;
  return {
    suggestions: isCurrent ? state.suggestions : [],
    isSearching: active && !isCurrent,
    failed: isCurrent && state.failed,
  };
}
