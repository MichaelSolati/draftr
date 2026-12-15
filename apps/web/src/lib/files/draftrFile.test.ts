import {describe, expect, it} from 'vitest';

import {MAX_DRAFTR_FILE_BYTES, readDraftrFile} from './draftrFile';

describe('readDraftrFile', () => {
  it('returns the text and a project name without the extension', async () => {
    const file = new File(['class A\n'], 'payments.v2.draftr');
    expect(await readDraftrFile(file)).toEqual({
      name: 'payments.v2',
      text: 'class A\n',
    });
  });

  it('rejects other file types and oversized files', async () => {
    for (const name of ['a.png', 'notes.txt']) {
      await expect(readDraftrFile(new File(['x'], name))).rejects.toThrow(
        'Choose a .draftr file.'
      );
    }
    const big = new File(['x'.repeat(MAX_DRAFTR_FILE_BYTES + 1)], 'a.draftr');
    await expect(readDraftrFile(big)).rejects.toThrow('larger than 1 MB');
  });
});
