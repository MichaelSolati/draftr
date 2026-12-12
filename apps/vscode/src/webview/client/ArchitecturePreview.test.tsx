// @vitest-environment happy-dom

import {act, cleanup, render, screen} from '@testing-library/react';
import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';

vi.mock('@draftr/canvas', () => ({
  ArchitectureCanvas: ({
    project,
    theme,
    autoLayoutOnEmptyPositions,
  }: {
    project: {
      classes: Array<{name: string; methods?: Array<{name: string}>}>;
      states?: Array<{name: string}>;
    };
    theme?: string;
    autoLayoutOnEmptyPositions?: boolean;
  }) => (
    <div
      data-testid="shared-canvas"
      data-theme={theme}
      data-auto-layout={String(Boolean(autoLayoutOnEmptyPositions))}
    >
      {project.classes.map(cls => (
        <div key={cls.name}>
          <span>{cls.name}</span>
          {cls.methods?.map(method => (
            <span key={method.name}>{method.name}</span>
          ))}
        </div>
      ))}
      {project.states?.map(st => <div key={st.name}>{st.name}</div>)}
    </div>
  ),
}));

import {createProjectFromText} from '../../utils/project';
import {ArchitecturePreview, detectVsCodeTheme} from './ArchitecturePreview';

const FULL_SPEC = `
class OrderService
  createOrder(): void
    call OrdersDB.insert()

state CartState
  items: string[]
`;

describe('ArchitecturePreview', () => {
  afterEach(() => {
    cleanup();
    document.body.className = '';
  });

  it('posts ready once on mount and renders the empty state before sync', () => {
    const postMessage = vi.fn();
    render(
      <ArchitecturePreview
        vscodeApi={{postMessage, setState: vi.fn(), getState: vi.fn()}}
      />
    );

    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith({type: 'ready'});
    expect(screen.getByText('draftr Architecture Diagram')).toBeTruthy();
  });

  it('syncs project into shared ArchitectureCanvas and tracks VS Code body theme', async () => {
    document.body.className = 'vscode-light';
    expect(detectVsCodeTheme()).toBe('light');

    const postMessage = vi.fn();
    render(
      <ArchitecturePreview
        vscodeApi={{postMessage, setState: vi.fn(), getState: vi.fn()}}
      />
    );

    act(() => {
      window.dispatchEvent(new MessageEvent('message', {data: {type: 'noop'}}));
    });
    expect(screen.getByText('draftr Architecture Diagram')).toBeTruthy();

    const project = createProjectFromText(FULL_SPEC, 'full.draftr');
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {data: {type: 'sync', project}})
      );
    });

    const canvas = screen.getByTestId('shared-canvas');
    expect(canvas.getAttribute('data-theme')).toBe('light');
    expect(canvas.getAttribute('data-auto-layout')).toBe('true');
    expect(screen.getByText('OrderService')).toBeTruthy();
    expect(screen.getByText('createOrder')).toBeTruthy();
    expect(screen.getByText('CartState')).toBeTruthy();

    await act(async () => {
      document.body.className = 'vscode-dark';
      await Promise.resolve();
    });
    expect(canvas.getAttribute('data-theme')).toBe('dark');
    expect(postMessage).toHaveBeenCalledTimes(1);
  });

  it('acquires global acquireVsCodeApi when no vscodeApi prop is passed', () => {
    const postMessage = vi.fn();
    const acquireSpy = vi.fn(() => ({
      postMessage,
      setState: vi.fn(),
      getState: vi.fn(),
    }));
    Object.defineProperty(globalThis, 'acquireVsCodeApi', {
      value: acquireSpy,
      configurable: true,
      writable: true,
    });

    try {
      render(<ArchitecturePreview />);
      expect(acquireSpy).toHaveBeenCalledTimes(1);
      expect(postMessage).toHaveBeenCalledWith({type: 'ready'});
    } finally {
      Reflect.deleteProperty(globalThis, 'acquireVsCodeApi');
    }
  });
});
