import {describe, expect, it} from 'vitest';

import {
  draftrDarkPrismTheme,
  draftrLightPrismTheme,
  draftrPrismLanguage,
  draftrSyntaxPrismLanguage,
  getDraftrPrismTheme,
} from './prism';
import {draftrTokens} from './tokens';

describe('Prism syntax and themes', () => {
  describe('draftrPrismLanguage', () => {
    it('defines regex pattern rules for syntax tokens', () => {
      expect(draftrPrismLanguage.comment.pattern.test('// a comment')).toBe(
        true
      );
      expect(draftrPrismLanguage.string.pattern.test('"hello"')).toBe(true);
      expect(draftrPrismLanguage.verb.pattern.test('call')).toBe(true);
      expect(draftrPrismLanguage.verb.pattern.test('->')).toBe(true);
      expect(draftrPrismLanguage.object_type.test('class')).toBe(true);
      expect(draftrPrismLanguage.object_type.test('ui')).toBe(true);
      expect(draftrPrismLanguage.type.pattern.test('string')).toBe(true);
      expect(draftrPrismLanguage.target.pattern.test('UserService')).toBe(true);
      expect(draftrPrismLanguage.punctuation.test('{')).toBe(true);
    });
  });

  describe('draftrSyntaxPrismLanguage', () => {
    it('defines regex patterns for documentation placeholder tokens', () => {
      expect(
        draftrSyntaxPrismLanguage.object_type.pattern.test('[object_type]')
      ).toBe(true);
      expect(draftrSyntaxPrismLanguage.target.pattern.test('[target]')).toBe(
        true
      );
      expect(
        draftrSyntaxPrismLanguage.modifier.pattern.test('[visibility]')
      ).toBe(true);
      expect(draftrSyntaxPrismLanguage.name.pattern.test('[name]')).toBe(true);
      expect(draftrSyntaxPrismLanguage.type.pattern.test('[type]')).toBe(true);
      expect(draftrSyntaxPrismLanguage.verb.pattern.test('[verb]')).toBe(true);
      expect(draftrSyntaxPrismLanguage.payload.pattern.test('[payload]')).toBe(
        true
      );
      expect(draftrSyntaxPrismLanguage.punctuation.test('(')).toBe(true);
    });
  });

  describe('getDraftrPrismTheme', () => {
    it('returns dark theme configuration with dark token colors', () => {
      const theme = getDraftrPrismTheme('dark');
      expect(theme.plain.backgroundColor).toBe('#0f172a');
      expect(theme.plain.color).toBe('#f8fafc');

      const commentStyle = theme.styles.find(s => s.types.includes('comment'));
      expect(commentStyle?.style.color).toBe(draftrTokens.dark.comment);

      const verbStyle = theme.styles.find(s => s.types.includes('verb'));
      expect(verbStyle?.style.color).toBe(draftrTokens.dark.verb);
    });

    it('returns light theme configuration with light token colors', () => {
      const theme = getDraftrPrismTheme('light');
      expect(theme.plain.backgroundColor).toBe('#f1f5f9');
      expect(theme.plain.color).toBe('#020617');

      const commentStyle = theme.styles.find(s => s.types.includes('comment'));
      expect(commentStyle?.style.color).toBe(draftrTokens.light.comment);

      const verbStyle = theme.styles.find(s => s.types.includes('verb'));
      expect(verbStyle?.style.color).toBe(draftrTokens.light.verb);
    });

    it('defaults to dark theme when mode is omitted', () => {
      const defaultTheme = getDraftrPrismTheme();
      expect(defaultTheme).toEqual(draftrDarkPrismTheme);
    });

    it('exports pre-instantiated themes', () => {
      expect(draftrDarkPrismTheme).toBeDefined();
      expect(draftrLightPrismTheme).toBeDefined();
    });
  });
});
