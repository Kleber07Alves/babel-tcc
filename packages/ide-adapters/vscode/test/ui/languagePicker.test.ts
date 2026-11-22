import { describe, it, expect } from 'vitest';
import manifestJson from '../../package.json';
import { readLanguageNames, buildLanguageItems, ExtensionManifest, LanguageQuickPickItem } from '../../src/ui/languagePicker';

const extensionManifest: ExtensionManifest = manifestJson as unknown as ExtensionManifest;

describe('readLanguageNames', () => {
  // Contract with the real manifest: the picker and Settings name the languages from the same list.
  it('reads every language name of the real manifest', () => {
    const languageNames: Map<string, string> = readLanguageNames(extensionManifest);

    expect(languageNames.size).toBe(10);
    expect(languageNames.get('pt-br')).toBe('Português (Brasil)');
    expect(languageNames.get('ja-jp-romaji')).toBe('日本語 (romaji)');
    expect(languageNames.get('ar-sa')).toBe('العربية');
  });

  it('returns no names when the manifest does not declare the language setting', () => {
    const manifestWithoutLanguage: ExtensionManifest = { contributes: { configuration: { properties: {} } } };

    expect(readLanguageNames(manifestWithoutLanguage).size).toBe(0);
  });
});

describe('buildLanguageItems', () => {
  it('labels each language with its name and keeps the code as the description', () => {
    const languageNames: Map<string, string> = new Map<string, string>([['es-es', 'Español'], ['zh-cn', '中文 (简体)']]);

    const languageItems: LanguageQuickPickItem[] = buildLanguageItems(['es-es', 'zh-cn'], languageNames);

    expect(languageItems).toEqual([
      { label: 'Español', description: 'es-es', code: 'es-es' },
      { label: '中文 (简体)', description: 'zh-cn', code: 'zh-cn' },
    ]);
  });

  it('offers a language without a name by its code, instead of leaving it out', () => {
    const languageItems: LanguageQuickPickItem[] = buildLanguageItems(['xx-yy'], new Map<string, string>());

    expect(languageItems).toEqual([{ label: 'xx-yy', code: 'xx-yy' }]);
  });
});
