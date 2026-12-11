import {type ClassValue, clsx} from 'clsx';
import {twMerge} from 'tailwind-merge';

/**
 * Merges conditional class names and resolves conflicting Tailwind utility classes.
 *
 * @param inputs - Class values accepted by `clsx`.
 * @returns Merged class string.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Converts a project name into a safe lowercase filename stem.
 *
 * Strips path separators and non-alphanumeric characters, returning `fallback`
 * when no valid characters remain.
 *
 * @param name - Raw user-supplied project name.
 * @param fallback - Filename stem used when `name` sanitizes to empty.
 * @returns Sanitized filename stem without extension.
 */
export function sanitizeFilename(
  name: string,
  fallback = 'draftr-project'
): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

/**
 * Writes text to the system clipboard without throwing when the Clipboard API
 * is unavailable or permission is denied.
 *
 * @param text - Plain-text string to copy.
 * @returns `true` if the write succeeded; `false` otherwise.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
