import {ReferencedChips} from '@draftr/canvas';
import {type ReferencedItem} from '@draftr/language-service';
import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import {ThemeProvider} from '../theme/ThemeProvider';
import {CodeEditor} from './CodeEditor';
import {QuickTextEditor} from './QuickTextEditor';

describe('Editor components', () => {
  it('renders ReferencedChips for all entity kinds and handles clicks', () => {
    const {container: emptyContainer} = render(<ReferencedChips items={[]} />);
    expect(emptyContainer.firstChild).toBeNull();

    const onSelect = vi.fn();
    const items: ReferencedItem[] = [
      {id: '1', name: 'AuthService', kind: 'class', member: 'login'},
      {id: '2', name: 'Users', kind: 'table'},
      {id: '3', name: '/api/v1', kind: 'api'},
      {id: '4', name: 'UserLogged', kind: 'event'},
      {id: '5', name: 'LoginForm', kind: 'ui'},
      {id: '6', name: 'AuthFlow', kind: 'state'},
    ];

    render(<ReferencedChips items={items} onSelectEntity={onSelect} />);
    fireEvent.click(screen.getByTitle('Jump to AuthService.login'));
    expect(onSelect).toHaveBeenCalledWith('entity-AuthService');
    fireEvent.click(screen.getByTitle('Jump to Users'));
    expect(onSelect).toHaveBeenCalledWith('table-Users');
  });

  it('renders CodeEditor with chips, footer, and keyboard shortcuts', () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const onChange = vi.fn();

    const {container} = render(
      <ThemeProvider>
        <CodeEditor
          value={'class AuthService\n  calls UserRepo.save'}
          onChange={onChange}
          showReferencedChips={true}
          showFooter={true}
          onSave={onSave}
          onCancel={onCancel}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('2 lines')).toBeDefined();
    expect(screen.getByTitle('Jump to UserRepo.save')).toBeDefined();

    const root = container.firstElementChild as HTMLElement;
    fireEvent.keyDown(root, {key: 'Enter', ctrlKey: true});
    expect(onSave).toHaveBeenCalled();

    fireEvent.keyDown(root, {key: 'Escape'});
    expect(onCancel).toHaveBeenCalled();
  });

  it('renders QuickTextEditor, inserts entity snippets, and shows diagnostics', () => {
    const onInsertSnippet = vi.fn();
    const onToggleMinimize = vi.fn();

    render(
      <ThemeProvider>
        <QuickTextEditor
          value={'class AuthService\n  public login(): void\n\nclass UserRepo'}
          onChange={vi.fn()}
          diagnostics={[
            {line: 2, message: 'Sample warning', severity: 'warning'},
          ]}
          entityCount={{classes: 2, ui: 0, connections: 1}}
          onInsertSnippet={onInsertSnippet}
          highlightedEntity="entity-AuthService"
          onToggleMinimize={onToggleMinimize}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('1 diagnostic')).toBeDefined();
    expect(screen.getByText('Sample warning')).toBeDefined();

    const insertBtn = screen.getByText('Insert Entity');
    for (const label of [
      'Class / Service',
      'Database Table',
      'REST API Route',
      'UI Component',
      'Event Stream',
      'State Slice',
    ]) {
      fireEvent.click(insertBtn);
      fireEvent.click(screen.getByText(label));
    }
    expect(onInsertSnippet).toHaveBeenCalledTimes(6);

    fireEvent.click(insertBtn);
    fireEvent.mouseDown(document.body);

    fireEvent.click(screen.getByTitle('Minimize Text Editor'));
    expect(onToggleMinimize).toHaveBeenCalled();
  });
});
