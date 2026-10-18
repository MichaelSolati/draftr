import {LanguageSupport, LRLanguage} from '@codemirror/language';
import {describe, expect, it} from 'vitest';

import {
  draftr,
  draftrDarkHighlightStyle,
  draftrEditorTheme,
  draftrHighlightStyle,
  draftrLanguage,
  draftrLightHighlightStyle,
  getDraftrEditorTheme,
  getDraftrHighlightStyle,
} from './codemirror';

describe('CodeMirror theme integration', () => {
  it('defines draftrLanguage as an LRLanguage with parser and extension', () => {
    expect(draftrLanguage).toBeInstanceOf(LRLanguage);
    expect(draftrLanguage.parser).toBeDefined();
    expect(draftrLanguage.extension).toBeDefined();
  });

  it('creates language support via draftr() function', () => {
    const support = draftr();
    expect(support).toBeInstanceOf(LanguageSupport);
    expect(support.language).toBe(draftrLanguage);
  });

  it('provides dark and light highlight styles', () => {
    expect(draftrDarkHighlightStyle).toBeDefined();
    expect(draftrLightHighlightStyle).toBeDefined();
    expect(draftrHighlightStyle).toBe(draftrDarkHighlightStyle);
  });

  it('returns appropriate highlight style based on theme mode', () => {
    expect(getDraftrHighlightStyle('dark')).toBe(draftrDarkHighlightStyle);
    expect(getDraftrHighlightStyle('light')).toBe(draftrLightHighlightStyle);
    expect(getDraftrHighlightStyle()).toBe(draftrDarkHighlightStyle);
  });

  it('creates editor theme extension for dark and light modes', () => {
    const darkTheme = getDraftrEditorTheme('dark');
    const lightTheme = getDraftrEditorTheme('light');
    expect(darkTheme).toBeDefined();
    expect(lightTheme).toBeDefined();
    expect(draftrEditorTheme).toBeDefined();
  });
});
