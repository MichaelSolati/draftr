import {fireEvent, render, screen} from '@testing-library/react';
import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {ErrorBoundary} from './ErrorBoundary';

const ProblemChild: React.FC<{shouldThrow: boolean}> = ({shouldThrow}) => {
  if (shouldThrow) {
    throw new Error('Render boom');
  }
  return <div>Healthy Content</div>;
};

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children when no error occurs', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>
    );
    expect(screen.getByText('Healthy Content')).toBeDefined();
  });

  it('renders fallback UI on error and recovers when reset', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();

    const {rerender} = render(
      <ErrorBoundary onReset={onReset}>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeDefined();
    expect(screen.queryByText('Render boom')).toBeNull();

    rerender(
      <ErrorBoundary onReset={onReset}>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>
    );

    fireEvent.click(screen.getByRole('button', {name: 'Try again'}));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy Content')).toBeDefined();
  });
});
