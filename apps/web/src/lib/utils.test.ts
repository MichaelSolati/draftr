import {afterEach, describe, expect, it, vi} from 'vitest';

import {cn, copyTextToClipboard, sanitizeFilename} from './utils';

describe('cn utility', () => {
  it('combines multiple class names', () => {
    expect(cn('px-2', 'py-1')).toBe('px-2 py-1');
  });

  it('handles conditional and falsy values', () => {
    expect(cn('base', false && 'hidden', null, undefined, 'active')).toBe(
      'base active'
    );
  });

  it('merges conflicting tailwind classes', () => {
    expect(cn('px-2 px-4 text-red-500 text-blue-500')).toBe(
      'px-4 text-blue-500'
    );
  });
});

describe('sanitizeFilename', () => {
  it('normalizes spaces and strips path traversal or special characters', () => {
    expect(sanitizeFilename('My Cool Project')).toBe('my-cool-project');
    expect(sanitizeFilename('../secret/../../file?name=1')).toBe(
      'secret-file-name-1'
    );
    expect(sanitizeFilename('   !!!   ')).toBe('draftr-project');
  });
});

describe('copyTextToClipboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns true when clipboard write succeeds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText},
      configurable: true,
    });

    await expect(copyTextToClipboard('hello')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('returns false when clipboard write rejects or is unavailable', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText},
      configurable: true,
    });
    await expect(copyTextToClipboard('hello')).resolves.toBe(false);

    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    await expect(copyTextToClipboard('hello')).resolves.toBe(false);
  });
});
