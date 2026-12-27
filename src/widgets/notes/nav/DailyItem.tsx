import type { RowRecord } from 'grist-plugin-api';
import { gristTsToDate, Icon } from '@lib';
import { CREATED_COL, itemIcon, noteTitle, T_DAILY } from '../constants';

function formatDay(value: unknown): string {
  const d = gristTsToDate(value);
  if (!d) return '';
  const now = new Date();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function DailyItem({ item, isActive, onSelect }: { item: RowRecord; isActive: boolean; onSelect: () => void }) {
  const day = formatDay(item[CREATED_COL]);
  return (
    <div className={`notes__nav-item${isActive ? ' notes__nav-item--active' : ''}`} onClick={onSelect}>
      <Icon name={itemIcon(T_DAILY)} className="notes__nav-icon" />
      <div className="notes__nav-flat-meta">
        <span className="notes__nav-label">{noteTitle(item)}</span>
        {day && <span className="notes__nav-subtitle">{day}</span>}
      </div>
    </div>
  );
}
