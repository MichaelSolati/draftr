import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {HighlightedCodeSnippet, SyntaxDocPanel} from './SyntaxDocPanel';

describe('SyntaxDocPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns null when isOpen is false', () => {
    const {container} = render(
      <SyntaxDocPanel isOpen={false} onClose={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders documentation sections, legend, copy, insert, and close actions', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText},
      configurable: true,
    });

    const onClose = vi.fn();
    const onInsert = vi.fn();
    render(
      <SyntaxDocPanel
        isOpen={true}
        onClose={onClose}
        onInsertSnippet={onInsert}
      />
    );

    expect(screen.getByText('DSL Syntax & Calling Guide')).toBeDefined();
    expect(
      screen.getByText('3-Level Hierarchy (2-Space Indents)')
    ).toBeDefined();
    expect(screen.getByText('Amber: Keyword')).toBeDefined();
    expect(screen.getByText('Purple: Action/Call')).toBeDefined();

    const copyBtns = screen.getAllByTitle('Copy snippet');
    fireEvent.click(copyBtns[0]);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));

    const insertBtns = screen.getAllByTitle('Insert into outline');
    expect(insertBtns.length).toBeGreaterThan(0);
    fireEvent.click(insertBtns[0]);
    expect(onInsert).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTitle('Close syntax guide'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('HighlightedCodeSnippet', () => {
    it('renders code lines inside a preformatted block', () => {
      const {container} = render(
        <HighlightedCodeSnippet
          code={'class OrderService\n  public checkout(): void'}
        />
      );
      const pre = container.querySelector('pre');
      expect(pre).toBeDefined();
      expect(pre?.textContent).toContain('class OrderService');
      expect(pre?.textContent).toContain('public checkout(): void');
    });
  });
});
