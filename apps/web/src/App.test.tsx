import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {beforeEach, describe, expect, it} from 'vitest';

import App from './App';
import {useProjectStore} from './lib/store/useProjectStore';

describe('App root integration', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#/');
    useProjectStore.setState({
      isEditorMinimized: false,
      isSyntaxDocsOpen: false,
      isPaletteOpen: false,
      isExportOpen: false,
      isAgentHandoffOpen: false,
      isProjectOpen: false,
      selectedEntityId: null,
    });
  });

  it('loads the workspace, toggles editor minimize/expand, and opens modals', async () => {
    render(<App />);

    await waitFor(() =>
      expect(screen.getByText('Quick-Text Outline')).toBeDefined()
    );

    fireEvent.click(screen.getByTitle('Minimize Text Editor'));
    expect(screen.getByText('Outline Editor')).toBeDefined();
    fireEvent.click(screen.getByTitle('Expand Outline Editor'));
    expect(screen.getByText('Quick-Text Outline')).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'Export'}));
    expect(
      screen.getByRole('dialog', {name: 'Export Architecture'})
    ).toBeDefined();
    fireEvent.keyDown(window, {key: 'Escape'});
    expect(
      screen.queryByRole('dialog', {name: 'Export Architecture'})
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', {name: 'Send to Agent'}));
    expect(
      screen.getByRole('dialog', {name: 'Send Specification to Agent'})
    ).toBeDefined();
    fireEvent.keyDown(window, {key: 'Escape'});

    fireEvent.click(screen.getByTitle('Toggle DSL Syntax & Calling Guide'));
    expect(screen.getByText('DSL Syntax & Calling Guide')).toBeDefined();
    fireEvent.click(screen.getByTitle('Close syntax guide'));
    expect(screen.queryByText('DSL Syntax & Calling Guide')).toBeNull();

    const canvasTab = screen.getByRole('tab', {name: 'Canvas'});
    const outlineTab = screen.getByRole('tab', {name: 'Outline'});
    fireEvent.click(canvasTab);
    expect(canvasTab.getAttribute('aria-selected')).toBe('true');
    fireEvent.click(outlineTab);
    expect(outlineTab.getAttribute('aria-selected')).toBe('true');
  });

  it('toggles CommandPalette via Cmd+K and triggers Fit View', async () => {
    render(<App />);
    await waitFor(() =>
      expect(screen.getByText('Quick-Text Outline')).toBeDefined()
    );

    fireEvent.keyDown(window, {key: 'k', metaKey: true});
    expect(screen.getByRole('dialog', {name: 'Command Palette'})).toBeDefined();

    fireEvent.click(screen.getByText('Fit View / Center Canvas'));
    expect(screen.queryByRole('dialog', {name: 'Command Palette'})).toBeNull();
  });

  it('creates a new project via ProjectModal, switches to it, and closes the modal', async () => {
    render(<App />);
    await waitFor(() =>
      expect(screen.getByText('Quick-Text Outline')).toBeDefined()
    );

    const projectName = useProjectStore.getState().project.name;
    fireEvent.click(screen.getByRole('button', {name: projectName}));
    expect(screen.getByRole('dialog', {name: 'Switch Project'})).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'Create New Project'}));
    fireEvent.change(
      screen.getByPlaceholderText('Project Name (e.g. Payment Gateway)'),
      {target: {value: 'Billing Platform'}}
    );
    fireEvent.click(screen.getByRole('button', {name: 'Create'}));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', {name: 'Switch Project'})).toBeNull();
      expect(useProjectStore.getState().project.name).toBe('Billing Platform');
    });
  });
});
