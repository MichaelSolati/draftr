import {fireEvent, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

import {ThemeProvider} from './ThemeProvider';
import {ThemeToggle} from './ThemeToggle';

describe('ThemeProvider and ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  it('applies default theme and switches themes via ThemeToggle', () => {
    render(
      <ThemeProvider defaultTheme="light">
        <ThemeToggle />
      </ThemeProvider>
    );

    expect(document.documentElement.classList.contains('light')).toBe(true);
    const toggleBtn = screen.getByRole('button', {name: /light/i});
    fireEvent.click(toggleBtn);

    const darkOption = screen.getByRole('button', {name: 'Dark'});
    fireEvent.click(darkOption);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('draftr-theme')).toBe('dark');
  });

  it('handles system theme and outside clicks on ThemeToggle', () => {
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener,
      removeEventListener,
      dispatchEvent: vi.fn(),
    }));

    render(
      <ThemeProvider defaultTheme="system">
        <div>
          <span data-testid="outside">Outside</span>
          <ThemeToggle />
        </div>
      </ThemeProvider>
    );

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(addEventListener).toHaveBeenCalledWith(
      'change',
      expect.any(Function)
    );

    const toggleBtn = screen.getByRole('button', {name: /system/i});
    fireEvent.click(toggleBtn);
    expect(screen.getByRole('button', {name: 'Light'})).toBeDefined();

    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(screen.queryByRole('button', {name: 'Light'})).toBeNull();
  });
});
