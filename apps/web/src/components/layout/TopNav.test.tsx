import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import {version as APP_VERSION} from '../../../package.json';
import {ThemeProvider} from '../theme/ThemeProvider';
import {TopNav} from './TopNav';

describe('TopNav', () => {
  it('triggers modal and drawer callbacks and omits legacy Import/Scaffold buttons', () => {
    const onOpenProjectModal = vi.fn();
    const onOpenExportModal = vi.fn();
    const onOpenAgentModal = vi.fn();
    const onOpenPalette = vi.fn();
    const onToggleSyntaxDocs = vi.fn();

    render(
      <ThemeProvider>
        <TopNav
          projectName="Core Architecture"
          onOpenProjectModal={onOpenProjectModal}
          onOpenExportModal={onOpenExportModal}
          onOpenAgentModal={onOpenAgentModal}
          onOpenPalette={onOpenPalette}
          onToggleSyntaxDocs={onToggleSyntaxDocs}
          isSyntaxDocsOpen={true}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('draftr')).toBeDefined();
    const versionLink = screen.getByRole('link', {name: `v${APP_VERSION}`});
    expect(versionLink.getAttribute('href')).toBe(
      `https://github.com/MichaelSolati/draftr/releases/tag/v${APP_VERSION}`
    );
    expect(versionLink.getAttribute('rel')).toBe('noopener noreferrer');
    expect(screen.queryByText('Import')).toBeNull();
    expect(screen.queryByText('Scaffold Code')).toBeNull();

    fireEvent.click(screen.getByText('Core Architecture'));
    expect(onOpenProjectModal).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Quick Actions'));
    expect(onOpenPalette).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Export'));
    expect(onOpenExportModal).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Send to Agent'));
    expect(onOpenAgentModal).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTitle('Toggle DSL Syntax & Calling Guide'));
    expect(onToggleSyntaxDocs).toHaveBeenCalledTimes(1);

    const docsLink = screen.getByRole('link', {name: /docs/i});
    expect(docsLink.getAttribute('href')).toBe(
      'https://michaelsolati.github.io/draftr/docs/'
    );
    expect(docsLink.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
