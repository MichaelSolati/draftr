import {type ArchitectureProject} from '@draftr/core';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';

import * as dbModule from '../../lib/storage/db';
import {saveProject} from '../../lib/storage/db';
import {ProjectModal} from './ProjectModal';

function makeProject(id: string, name: string): ArchitectureProject {
  return {
    id,
    name,
    rawOutlineText: '',
    classes: [],
    uiComponents: [],
    connections: [],
    createdAt: 100,
    updatedAt: 200,
  };
}

describe('ProjectModal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('lists projects, creates a new project, switches, and deletes with confirmation', async () => {
    await saveProject(makeProject('p-1', 'Alpha Spec'));
    await saveProject(makeProject('p-2', 'Beta Spec'));

    const onClose = vi.fn();
    const onSelectProject = vi.fn();
    const onCreateProject = vi.fn();
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true)
    );

    render(
      <ProjectModal
        isOpen={true}
        activeProjectId="p-1"
        onClose={onClose}
        onSelectProject={onSelectProject}
        onCreateProject={onCreateProject}
      />
    );

    await waitFor(() => expect(screen.getByText('Alpha Spec')).toBeDefined());
    expect(screen.getByText('Beta Spec')).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'Create New Project'}));
    const input = screen.getByPlaceholderText(
      'Project Name (e.g. Payment Gateway)'
    );
    fireEvent.change(input, {target: {value: '  Gamma Spec  '}});
    fireEvent.click(screen.getByRole('button', {name: 'Create'}));
    expect(onCreateProject).toHaveBeenCalledWith('Gamma Spec');

    fireEvent.click(screen.getByText('Beta Spec'));
    expect(onSelectProject).toHaveBeenCalledWith('p-2');
    expect(onClose).toHaveBeenCalled();

    const deleteButtons = screen.getAllByTitle('Delete project');
    fireEvent.click(deleteButtons[1]);
    await waitFor(() => expect(screen.queryByText('Beta Spec')).toBeNull());
  });

  it('surfaces an inline error banner when loading projects fails', async () => {
    vi.spyOn(dbModule, 'listProjects').mockRejectedValueOnce(
      new Error('DB locked')
    );

    render(
      <ProjectModal
        isOpen={true}
        activeProjectId="p-1"
        onClose={vi.fn()}
        onSelectProject={vi.fn()}
        onCreateProject={vi.fn()}
      />
    );

    await waitFor(() =>
      expect(screen.getByText('Failed to load projects.')).toBeDefined()
    );
  });

  it('imports a dropped or picked file and rejects other file types', async () => {
    await saveProject(makeProject('p-1', 'Alpha Spec'));
    const onImportProject = vi.fn();

    render(
      <ProjectModal
        isOpen={true}
        activeProjectId="p-1"
        onClose={vi.fn()}
        onSelectProject={vi.fn()}
        onCreateProject={vi.fn()}
        onImportProject={onImportProject}
      />
    );
    await waitFor(() => expect(screen.getByText('Alpha Spec')).toBeDefined());

    const dropZone = screen.getByText(/drop a .draftr file here/)
      .parentElement as HTMLElement;
    fireEvent.drop(dropZone, {
      dataTransfer: {
        types: ['Files'],
        files: [new File(['class Dropped\n'], 'dropped.draftr')],
      },
    });
    await waitFor(() =>
      expect(onImportProject).toHaveBeenCalledWith({
        name: 'dropped',
        text: 'class Dropped\n',
      })
    );

    const input = screen.getByLabelText('Choose a draftr file');
    fireEvent.change(input, {
      target: {files: [new File(['class Next\n'], 'next.draftr')]},
    });
    await waitFor(() =>
      expect(onImportProject).toHaveBeenLastCalledWith({
        name: 'next',
        text: 'class Next\n',
      })
    );

    fireEvent.change(input, {
      target: {files: [new File(['x'], 'photo.png')]},
    });
    await waitFor(() =>
      expect(screen.getByText('Choose a .draftr file.')).toBeDefined()
    );
  });
});
