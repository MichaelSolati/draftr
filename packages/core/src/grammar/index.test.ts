import {describe, expect, it} from 'vitest';

import {parser} from './index';

describe('draftr grammar parser', () => {
  it('parses a basic draftr program', () => {
    const source = `
ui Storefront
  call Api.checkout()
`;
    const tree = parser.parse(source);
    expect(tree).toBeDefined();
    expect(tree.topNode.name).toBe('Program');
  });
});
