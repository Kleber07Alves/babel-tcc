import * as vscode from 'vscode';
import { CONFIG_KEYS } from '../config/constants';

/** A language offered by "Select Language", carrying the code that goes to the settings. */
export interface LanguageQuickPickItem extends vscode.QuickPickItem {
  /** Code written to the settings, such as `pt-br`. */
  code: string;
}

/** Manifest entry of a setting that pairs each code with the name shown for it. */
export interface ManifestEnumSetting {
  enum: string[];
  enumItemLabels: string[];
}

/** The part of the extension manifest that declares the settings. */
export interface ExtensionManifest {
  contributes: {
    configuration: {
      properties: Record<string, ManifestEnumSetting>;
    };
  };
}

/**
 * Reads the name of each language from the extension manifest, where the Settings editor already
 * takes them from (tarefa114). Reading them here keeps a single list: a language added to the
 * manifest is named the same way in Settings and in the picker (WCAG 3.2.4).
 * @param manifest - The extension manifest, as `context.extension.packageJSON` gives it.
 * @returns The name of each language by its code; empty if the manifest has no names for them.
 */
export function readLanguageNames(manifest: ExtensionManifest): Map<string, string> {
  const languageNames: Map<string, string> = new Map<string, string>();
  // The manifest comes from VS Code untyped; a missing entry is normalized here into an empty list.
  const languageSetting: ManifestEnumSetting | undefined =
    manifest.contributes.configuration.properties[CONFIG_KEYS.LANGUAGE];
  if (!languageSetting) {
    return languageNames;
  }

  languageSetting.enum.forEach((code: string, index: number): void => {
    languageNames.set(code, languageSetting.enumItemLabels[index]);
  });
  return languageNames;
}

/**
 * Builds the items of the language picker: the language's own name as the label, read by screen
 * readers and understood without knowing the code, and the code as the description, matching what
 * Settings and the status bar show.
 * @param languageCodes - The languages to offer, as the Core lists them.
 * @param languageNames - The name of each language by its code.
 * @returns One item per language, in the given order; a language without a name is offered by code.
 */
export function buildLanguageItems(languageCodes: string[], languageNames: Map<string, string>): LanguageQuickPickItem[] {
  return languageCodes.map((code: string): LanguageQuickPickItem => {
    const languageName: string | undefined = languageNames.get(code);
    if (languageName === undefined) {
      return { label: code, code };
    }
    return { label: languageName, description: code, code };
  });
}
