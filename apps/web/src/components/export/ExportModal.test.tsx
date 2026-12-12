import {type ArchitectureProject} from '@draftr/core';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {ExportModal} from './ExportModal';

const testProject: ArchitectureProject = {
  id: 'exp-1',
  name: 'Order / Billing App',
  rawOutlineText: 'class OrderService\n  public pay(): void',
  classes: [
    {
      id: 'entity-OrderService',
      name: 'OrderService',
      kind: 'class',
      properties: [],
      methods: [
        {name: 'pay', visibility: 'public', parameters: [], returnType: 'void'},
      ],
    },
  ],
  uiComponents: [],
  tables: [
    {
      id: 'table-Orders',
      name: 'Orders',
      columns: [{name: 'id', type: 'uuid', isPrimary: true}],
    },
  ],
  connections: [],
  createdAt: 0,
  updatedAt: 0,
};

describe('ExportModal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('switches across all 4 export tabs, copies code, and downloads sanitized files', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText},
      configurable: true,
    });
    const createObjectURL = vi.fn().mockReturnValue('blob:mock');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(
      <ExportModal project={testProject} isOpen={true} onClose={vi.fn()} />
    );

    expect(screen.getByText(/classDiagram/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'ER Diagram (DB)'}));
    expect(screen.getByText(/erDiagram/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'System Flowchart'}));
    expect(screen.getByText(/flowchart/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'JSON AST Schema'}));
    expect(screen.getByText(/"OrderService"/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'Copy Code'}));
    await waitFor(() => expect(screen.getByText('Copied')).toBeDefined());

    fireEvent.click(screen.getByRole('button', {name: 'Download File'}));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
  });
});
