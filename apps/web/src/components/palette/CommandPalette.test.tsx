import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import {ThemeProvider} from '../theme/ThemeProvider';
import {CommandPalette} from './CommandPalette';

describe('CommandPalette', () => {
  it('filters commands, executes actions, and closes on Escape or Cmd+K', () => {
    const onClose = vi.fn();
    const onInsertSnippet = vi.fn();
    const onOpenExport = vi.fn();
    const onOpenAgent = vi.fn();
    const onOpenProjects = vi.fn();
    const onFitView = vi.fn();

    render(
      <ThemeProvider>
        <CommandPalette
          isOpen={true}
          onClose={onClose}
          onInsertSnippet={onInsertSnippet}
          onOpenExport={onOpenExport}
          onOpenAgent={onOpenAgent}
          onOpenProjects={onOpenProjects}
          onFitView={onFitView}
        />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByText('Insert Class Spec'));
    expect(onInsertSnippet).toHaveBeenCalledWith(
      expect.stringContaining('class NewService')
    );

    fireEvent.click(screen.getByText('Insert State Slice'));
    expect(onInsertSnippet).toHaveBeenCalledWith(
      expect.stringContaining('state NewState')
    );

    fireEvent.click(screen.getByText('Export Architecture (Mermaid / JSON)'));
    expect(onOpenExport).toHaveBeenCalled();

    fireEvent.click(screen.getByText('Send Spec to Coding Agent'));
    expect(onOpenAgent).toHaveBeenCalled();

    fireEvent.click(screen.getByText('Switch Workspace Project'));
    expect(onOpenProjects).toHaveBeenCalled();

    fireEvent.click(screen.getByText('Fit View / Center Canvas'));
    expect(onFitView).toHaveBeenCalled();

    fireEvent.click(screen.getByText(/Toggle Theme/));

    const search = screen.getByPlaceholderText(
      'Type a command or search actions...'
    );
    fireEvent.change(search, {target: {value: 'nonexistent-xyz'}});
    expect(screen.getByText('No matching commands found.')).toBeDefined();

    fireEvent.keyDown(window, {key: 'Escape'});
    fireEvent.keyDown(window, {key: 'k', metaKey: true});
    expect(onClose).toHaveBeenCalled();
  });

  it('returns null when closed', () => {
    const {container} = render(
      <ThemeProvider>
        <CommandPalette
          isOpen={false}
          onClose={vi.fn()}
          onInsertSnippet={vi.fn()}
          onOpenExport={vi.fn()}
          onOpenAgent={vi.fn()}
          onOpenProjects={vi.fn()}
        />
      </ThemeProvider>
    );
    expect(container.firstChild).toBeNull();
  });
});
