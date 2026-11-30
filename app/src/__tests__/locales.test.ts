import en from '@/i18n/locales/en.json';
import fr from '@/i18n/locales/fr.json';
import sv from '@/i18n/locales/sv.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((flat, [key, value]) => {
    const path = prefix === '' ? key : `${prefix}.${key}`;
    return typeof value === 'string'
      ? { ...flat, [path]: value }
      : { ...flat, ...flatten(value, path) };
  }, {});
}

function placeholders(text: string): string[] {
  return (text.match(/{{\s*\w+\s*}}/g) ?? []).sort();
}

const reference = flatten(en);

describe.each([
  ['fr', fr],
  ['sv', sv],
])('%s locale', (_name, locale) => {
  const flat = flatten(locale);

  it('has exactly the keys of the English file', () => {
    expect(Object.keys(flat).sort()).toEqual(Object.keys(reference).sort());
  });

  it('has no empty value and keeps the same placeholders', () => {
    for (const [key, value] of Object.entries(flat)) {
      expect(value.trim()).not.toBe('');
      expect(placeholders(value)).toEqual(placeholders(reference[key]));
    }
  });
});
