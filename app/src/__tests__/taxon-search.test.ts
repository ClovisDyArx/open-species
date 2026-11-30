import { parseSuggestions } from '@/services/taxon-search';

const response = {
  results: [
    {
      key: 1,
      canonicalName: 'Uapaca kirkiana',
      vernacularNames: [{ vernacularName: 'mesange', language: 'fra' }],
    },
    {
      key: 2,
      canonicalName: 'Parus montanus',
      vernacularNames: [
        { vernacularName: 'Talltita', language: 'swe' },
        { vernacularName: 'Mésange boréale', language: 'fra' },
        { vernacularName: 'Willow Tit', language: 'eng' },
      ],
    },
    { key: 3, canonicalName: 'Poecile montanus x Lophophanes cristatus' },
    { key: 2, canonicalName: 'Parus montanus' },
    { key: 4, scientificName: 'Parus major Linnaeus, 1758', vernacularNames: [] },
    { key: 5, canonicalName: 'Anonchotaenia globata' },
  ],
};

describe('parseSuggestions', () => {
  it('ranks exact then prefix matches first, in any diacritic form, and drops noise', () => {
    const names = parseSuggestions(response, 'fr', 'mesange').map((s) => s.scientificName);
    expect(names).toEqual(['Uapaca kirkiana', 'Parus montanus']);
    expect(parseSuggestions(response, 'fr', 'MÉSANGE b')[0].scientificName).toBe('Parus montanus');
  });

  it('picks the vernacular name in the app language, then English', () => {
    expect(parseSuggestions(response, 'sv', 'talltita')[0].vernacularName).toBe('Talltita');
    expect(parseSuggestions(response, 'fr', 'talltita')[0].vernacularName).toBe('Mésange boréale');
    expect(parseSuggestions(response, 'de', 'talltita')[0].vernacularName).toBe('Willow Tit');
  });

  it('drops hybrids and duplicates and prefixes ids with gbif:', () => {
    const all = parseSuggestions(response, 'en', 'parus');
    expect(all.map((s) => s.taxonId)).toEqual(['gbif:2', 'gbif:4']);
  });

  it('copes with an empty or malformed response', () => {
    expect(parseSuggestions({}, 'en', 'x')).toEqual([]);
  });
});
