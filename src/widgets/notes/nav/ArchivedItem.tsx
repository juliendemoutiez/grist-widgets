import type { RowRecord } from 'grist-plugin-api';
import { noteTitle } from '../constants';
import { NavIcon } from './NavIcon';
import type { NavTreeHandlers, NavTreeState } from './NavItem';
import { getArchivedChildren } from './noteTree';
import type { ChildrenMap } from './noteTree';

interface ArchivedItemProps {
  item: RowRecord;
  childrenMap: ChildrenMap;
  depth?: number;
  ts: NavTreeState;
  th: NavTreeHandlers;
}

/** An archived note and its archived children: it can be read and folded, not moved nor edited. */
export function ArchivedItem({ item, childrenMap, depth = 0, ts, th }: ArchivedItemProps) {
  const children    = getArchivedChildren(childrenMap, item.id);
  const hasChildren = children.length > 0;
  const isExpanded  = ts.expandedFolders.has(item.id);

  return (
    <>
      <div
        className={[
          'notes__nav-item',
          'notes__nav-item--no-actions',
          ts.selectedId === item.id ? 'notes__nav-item--active' : '',
          hasChildren ? 'notes__nav-item--has-children' : '',
        ].filter(Boolean).join(' ')}
        style={depth > 0 ? { paddingLeft: `${0.75 + depth * 0.75}rem` } : undefined}
        onClick={() => th.onSelect(item.id)}
      >
        <NavIcon item={item} hasChildren={hasChildren} isExpanded={isExpanded} onToggle={() => th.onExpandToggle(item.id)} />
        <span className="notes__nav-label">{noteTitle(item)}</span>
      </div>
      {hasChildren && isExpanded && children.map((child) => (
        <ArchivedItem key={child.id} item={child} childrenMap={childrenMap} depth={depth + 1} ts={ts} th={th} />
      ))}
    </>
  );
}
