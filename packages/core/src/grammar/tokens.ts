import {
  ContextTracker,
  ExternalTokenizer,
  type InputStream,
  type Stack,
} from '@lezer/lr';

import {blankLineStart, dedent, eof, indent, newline} from './parser.terms';

const space = 32;
const tab = 9;
const nline = 10;
const carriageReturn = 13;

function isLineBreak(ch: number): boolean {
  return ch === nline || ch === carriageReturn;
}

interface InputReader {
  read(from: number, to: number): string;
}

export const newlines = new ExternalTokenizer(
  (input: InputStream, stack: Stack) => {
    let prev: number;
    if (input.next < 0) {
      input.acceptToken(eof);
    } else if (
      ((prev = input.peek(-1)) < 0 || isLineBreak(prev)) &&
      stack.canShift(blankLineStart)
    ) {
      let spaces = 0;
      while (input.next === space || input.next === tab) {
        input.advance();
        spaces++;
      }
      if (
        input.next === nline ||
        input.next === carriageReturn ||
        (input.next === 47 && input.peek(1) === 47) ||
        input.next < 0
      ) {
        input.acceptToken(blankLineStart, -spaces);
      }
    } else if (isLineBreak(input.next)) {
      input.acceptToken(newline, 1);
    }
  },
  {contextual: true}
);

export const indentation = new ExternalTokenizer(
  (input: InputStream, stack: Stack) => {
    const context = stack.context as Context;
    const prev = input.peek(-1);
    if (prev === nline || prev === carriageReturn) {
      let depth = 0;
      let chars = 0;
      for (;;) {
        if (input.next === space) {
          depth++;
        } else if (input.next === tab) {
          depth += 2;
        } else {
          break;
        }
        input.advance();
        chars++;
      }
      if (
        depth !== context.indent &&
        input.next !== nline &&
        input.next !== carriageReturn &&
        !(input.next === 47 && input.peek(1) === 47) &&
        input.next >= 0
      ) {
        if (depth < context.indent) {
          input.acceptToken(dedent, -chars);
        } else {
          input.acceptToken(indent);
        }
      }
    }
  }
);

class Context {
  readonly hash: number;
  constructor(
    readonly parent: Context | null,
    readonly indent: number
  ) {
    this.hash =
      ((parent ? (parent.hash + (parent.hash << 8)) | 0 : 0) +
        indent +
        (indent << 4)) |
      0;
  }
}

const topIndent = new Context(null, 0);

function countIndent(spaceStr: string): number {
  let depth = 0;
  for (let i = 0; i < spaceStr.length; i++) {
    depth += spaceStr.charCodeAt(i) === tab ? 2 : 1;
  }
  return depth;
}

export const trackIndent = new ContextTracker<Context>({
  start: topIndent,
  shift(context, term, stack, input) {
    if (term === indent) {
      return new Context(
        context,
        countIndent(
          (input as unknown as InputReader).read(input.pos, stack.pos)
        )
      );
    }
    if (term === dedent) {
      return context.parent!;
    }
    return context;
  },
  hash(context) {
    return context.hash;
  },
});
