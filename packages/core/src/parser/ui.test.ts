import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('ui component parsing', () => {
  it('parses nested UI components with props, emits, render, and bindings', () => {
    const code = `
ui UserDashboard
  prop title?: string
  prop count: number
  emit selected: User
  binds UserState
  render UserCard

  ui UserCard
    prop user: User
    emit click: void
    render Avatar
`;
    const result = parseOutline(code);

    expect(result.uiComponents).toHaveLength(2);
    const dashboard = result.uiComponents.find(
      u => u.name === 'UserDashboard'
    )!;
    const card = result.uiComponents.find(u => u.name === 'UserCard')!;

    expect(dashboard.parentId).toBeUndefined();
    expect(dashboard.children).toContain(card.id);
    expect(card.parentId).toBe(dashboard.id);

    expect(dashboard.props).toHaveLength(2);
    expect(dashboard.props![0]).toEqual({
      name: 'title',
      isOptional: true,
      type: 'string',
    });
    expect(dashboard.props![1]).toEqual({
      name: 'count',
      isOptional: undefined,
      type: 'number',
    });

    expect(dashboard.emits).toContainEqual({
      name: 'selected',
      payloadType: 'User',
    });
    expect(dashboard.boundLogicEntities).toContain('UserState');
    expect(dashboard.renderedComponents).toContain('UserCard');

    const renderEdge = result.connections.find(
      c => c.sourceId === dashboard.id && c.type === 'render'
    );
    expect(renderEdge?.targetId).toBe('ui-UserCard');

    const bindsEdge = result.connections.find(
      c => c.sourceId === dashboard.id && c.type === 'binds'
    );
    expect(bindsEdge?.targetId).toBe('entity-UserState');
  });

  it('parses actions inside UI components', () => {
    const code = `
ui NavHeader
  emit notification: NotificationData
  render MenuDropdown
`;
    const result = parseOutline(code);
    const nav = result.uiComponents[0];
    expect(nav.emits).toContainEqual({
      name: 'notification',
      payloadType: 'NotificationData',
    });
    expect(nav.renderedComponents).toContain('MenuDropdown');
  });
});
