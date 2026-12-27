import type { RowRecord } from 'grist-plugin-api';
import { Icon } from '@lib';
import { ICON_COL, T_NOTE, TYPE_COL, itemIcon } from '../constants';

/** Icon of a note in the navigation. When the note has children, it turns into a caret on hover and folds them. */
export function NavIcon({ item, hasChildren, isExpanded, onToggle }: {
  item: RowRecord; hasChildren: boolean; isExpanded: boolean; onToggle: () => void;
}) {
  return (
    <span
      className="notes__nav-icon-wrap"
      onClick={hasChildren ? (e) => { e.stopPropagation(); onToggle(); } : undefined}
    >
      {item[ICON_COL] ? (
        <span className="notes__nav-icon notes__nav-icon--note notes__nav-icon--emoji">{String(item[ICON_COL])}</span>
      ) : (
        <Icon name={itemIcon(String(item[TYPE_COL] ?? T_NOTE))} className="notes__nav-icon notes__nav-icon--note" />
      )}
      {hasChildren && (
        <Icon name={isExpanded ? 'expand_more' : 'chevron_right'} className="notes__nav-icon notes__nav-icon--caret" />
      )}
    </span>
  );
}
