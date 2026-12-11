import {type ArchitectureProject} from '@draftr/core';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {AgentHandoffModal} from './AgentHandoffModal';

const testProject: ArchitectureProject = {
  id: 'ch-1',
  name: 'SpecProject',
  rawOutlineText: 'class AuthService',
  classes: [
    {
      id: 'entity-AuthService',
      name: 'AuthService',
      kind: 'class',
      properties: [],
      methods: [],
    },
  ],
  uiComponents: [],
  connections: [],
  createdAt: 0,
  updatedAt: 0,
};

describe('AgentHandoffModal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('copies formatted prompt and handles bridge success and failure responses', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText},
      configurable: true,
    });

    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Unavailable',
      } as unknown as Response);

    render(
      <AgentHandoffModal
        project={testProject}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/<draftr_specification/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'Copy Prompt'}));
    await waitFor(() =>
      expect(screen.getByText('Copied to Clipboard')).toBeDefined()
    );

    fireEvent.click(screen.getByRole('button', {name: 'Send to Agent Bridge'}));
    await waitFor(() =>
      expect(
        screen.getByText('Specification sent to the local agent bridge.')
      ).toBeDefined()
    );

    fireEvent.click(screen.getByRole('button', {name: 'Send to Agent Bridge'}));
    await waitFor(() =>
      expect(screen.getByText(/Bridge responded with status 503/)).toBeDefined()
    );
  });
});
