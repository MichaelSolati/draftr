export type EnclosingBlockKind = 'ui' | 'class' | 'root';

export interface ShortcutExpansion {
  startColumn: number;
  endColumn: number;
  replacement: string;
}

/**
 * Computes the next line's indentation level in spaces for the 3-tier draftr hierarchy
 * (top-level entity -> 2 spaces, method/endpoint -> +2 spaces, action -> same indent).
 */
export function computeDraftrIndent(prevLineText: string): number {
  const trimmed = prevLineText.trim();
  const indentMatch = prevLineText.match(/^(\s*)/);
  const currentIndent = indentMatch ? indentMatch[1].length : 0;

  if (!trimmed) {
    return currentIndent;
  }

  if (
    /^(?:abstract\s+class|class|interface|ui|db|table|api|event|state|type)\b/i.test(
      trimmed
    )
  ) {
    return currentIndent + 2;
  }

  if (
    /^(?:(?:public|private|protected|readonly|get|set|override|static|async)\b\s*)*[A-Za-z0-9_$]+\s*\(.*?\)/i.test(
      trimmed
    )
  ) {
    return currentIndent + 2;
  }

  if (
    /^(?:calls|call|invokes|emit|dispatch|query|mutate|render|->)\s+/i.test(
      trimmed
    )
  ) {
    return currentIndent;
  }

  return currentIndent;
}

/**
 * Finds the enclosing column-0 entity block kind above `lineIndex` (0-indexed).
 */
export function getEnclosingBlockKind(
  lines: readonly string[],
  lineIndex: number
): EnclosingBlockKind {
  for (let i = lineIndex - 1; i >= 0; i--) {
    const rawLine = lines[i];
    if (rawLine === undefined) continue;
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;

    if (!rawLine.startsWith(' ') && !rawLine.startsWith('\t')) {
      if (/^ui\b/i.test(trimmed)) {
        return 'ui';
      }
      if (/^(?:abstract\s+class|class|interface)\b/i.test(trimmed)) {
        return 'class';
      }
      return 'root';
    }
  }
  return 'root';
}

/**
 * Resolves a line-start typing shortcut triggered on Space (`+`, `-`, `#`, or `->`)
 * into its canonical keyword replacement and 0-based column range on the current line.
 */
export function resolveShortcutExpansion(
  lineBeforeSpace: string,
  context: EnclosingBlockKind
): ShortcutExpansion | null {
  const match = lineBeforeSpace.match(/^(\s*)([+#-]|->)$/);
  if (!match) {
    return null;
  }

  const leadingSpaces = match[1];
  const symbol = match[2];
  let replacement: string | null = null;

  if (symbol === '+') {
    replacement = 'public ';
  } else if (symbol === '-') {
    replacement = 'private ';
  } else if (symbol === '#') {
    replacement = 'protected ';
  } else if (symbol === '->') {
    replacement = context === 'ui' ? 'binds ' : 'call ';
  }

  if (!replacement) {
    return null;
  }

  return {
    startColumn: leadingSpaces.length,
    endColumn: lineBeforeSpace.length,
    replacement,
  };
}
