import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import {EntityInsertMenu} from './EntityInsertMenu';

describe('EntityInsertMenu', () => {
  it('renders all 7 entity templates and emits valid snippets on click', () => {
    const onInsert = vi.fn();
    render(<EntityInsertMenu onInsert={onInsert} />);

    const cases: Array<{label: string; expectedPrefix: RegExp}> = [
      {label: 'Class / Service', expectedPrefix: /\nclass Service_\d{4}\n/},
      {label: 'Function', expectedPrefix: /\nfunction run_\d{4}\(\): void\n/},
      {label: 'Database Table', expectedPrefix: /\ndb Table_\d{4}\n/},
      {
        label: 'REST API Route',
        expectedPrefix: /\napi \/api\/v1\/resource_\d{4}\n/,
      },
      {label: 'UI Component', expectedPrefix: /\nui View_\d{4}\n/},
      {
        label: 'Event Stream',
        expectedPrefix: /\nevent Event_\d{4}\(Payload\)\n/,
      },
      {label: 'State Slice', expectedPrefix: /\nstate State_\d{4}\n/},
    ];

    for (const {label, expectedPrefix} of cases) {
      fireEvent.click(screen.getByText(label));
      const lastArg = onInsert.mock.calls.at(-1)?.[0] as string;
      expect(lastArg).toMatch(expectedPrefix);
    }

    expect(onInsert).toHaveBeenCalledTimes(7);
  });
});
