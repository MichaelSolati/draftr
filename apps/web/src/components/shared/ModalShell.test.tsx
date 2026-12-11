import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import {ModalShell} from './ModalShell';

describe('ModalShell', () => {
  it('returns null when closed', () => {
    const {container} = render(
      <ModalShell isOpen={false} title="Demo" onClose={vi.fn()}>
        <div>Body</div>
      </ModalShell>
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders dialog and closes via close button, backdrop, and Escape', () => {
    const onClose = vi.fn();
    render(
      <ModalShell
        isOpen={true}
        title="Demo Modal"
        icon={<span data-testid="modal-icon">*</span>}
        onClose={onClose}
      >
        <div>Modal Body</div>
      </ModalShell>
    );

    expect(screen.getByRole('dialog', {name: 'Demo Modal'})).toBeDefined();
    expect(screen.getByText('Modal Body')).toBeDefined();

    fireEvent.click(screen.getByText('Modal Body'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTitle('Close Demo Modal'));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, {key: 'Escape'});
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('dialog').parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
