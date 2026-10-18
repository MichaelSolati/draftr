import {describe, expect, it} from 'vitest';

import {draftrTokens} from './tokens';

describe('draftrTokens', () => {
  it('defines valid hex colors for dark palette', () => {
    const hexPattern = /^#[0-9a-fA-F]{6}$/;
    expect(draftrTokens.dark.object_type).toMatch(hexPattern);
    expect(draftrTokens.dark.verb).toMatch(hexPattern);
    expect(draftrTokens.dark.modifier).toMatch(hexPattern);
    expect(draftrTokens.dark.target).toMatch(hexPattern);
    expect(draftrTokens.dark.type).toMatch(hexPattern);
    expect(draftrTokens.dark.name).toMatch(hexPattern);
    expect(draftrTokens.dark.name_fn).toMatch(hexPattern);
    expect(draftrTokens.dark.comment).toMatch(hexPattern);
    expect(draftrTokens.dark.string).toMatch(hexPattern);
  });

  it('defines valid hex colors for light palette', () => {
    const hexPattern = /^#[0-9a-fA-F]{6}$/;
    expect(draftrTokens.light.object_type).toMatch(hexPattern);
    expect(draftrTokens.light.verb).toMatch(hexPattern);
    expect(draftrTokens.light.modifier).toMatch(hexPattern);
    expect(draftrTokens.light.target).toMatch(hexPattern);
    expect(draftrTokens.light.type).toMatch(hexPattern);
    expect(draftrTokens.light.name).toMatch(hexPattern);
    expect(draftrTokens.light.name_fn).toMatch(hexPattern);
    expect(draftrTokens.light.comment).toMatch(hexPattern);
    expect(draftrTokens.light.string).toMatch(hexPattern);
  });

  it('has consistent keys across dark and light palettes', () => {
    const darkKeys = Object.keys(draftrTokens.dark).sort();
    const lightKeys = Object.keys(draftrTokens.light).sort();
    expect(darkKeys).toEqual(lightKeys);
  });
});
