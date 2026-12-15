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

  describe('call targets', () => {
    const nodeNames = (source: string) => {
      const names: string[] = [];
      parser.parse(source).iterate({
        enter: node => {
          names.push(node.name);
        },
      });
      return names;
    };

    it('parses a function target', () => {
      const names = nodeNames('class S\n  run(): void\n    call ::helper\n');
      expect(names).toContain('FunctionTarget');
      expect(names).not.toContain('⚠');
    });

    it('rejects a member on a function target', () => {
      expect(
        nodeNames('class S\n  run(): void\n    call ::helper.x\n')
      ).toContain('⚠');
    });

    it('parses an endpoint target with a payload', () => {
      const names = nodeNames(
        'ui Cart\n  call Orders POST /orders/{id}(item: Item)\n'
      );
      expect(names).toContain('EndpointTarget');
      expect(names).not.toContain('⚠');
    });
  });
});
