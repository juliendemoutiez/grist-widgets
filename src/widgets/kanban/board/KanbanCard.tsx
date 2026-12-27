import './KanbanCard.scss';
import type { RowRecord } from 'grist-plugin-api';
import { Avatar, Icon, formatCellValue, formatDate, isBeforeToday } from '@lib';
import type { KanbanColumns } from '../config/types';

interface KanbanCardProps {
  record: RowRecord;
  columns: KanbanColumns;
  isDone: boolean;
  isSelected: boolean;
  onClick: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

export function KanbanCard({ record, columns, isDone, isSelected, onClick, onDragStart, onDragEnd }: KanbanCardProps) {
  const title = record[columns.title] ? String(record[columns.title]) : 'Sans titre';
  const subtitle = columns.subtitle && record[columns.subtitle] ? String(record[columns.subtitle]) : null;
  const assignee = columns.assignee && record[columns.assignee] ? String(record[columns.assignee]) : null;

  const dueDateRaw = columns.dueDate ? record[columns.dueDate] : null;
  let dueDateTs: number | null = null;
  if (typeof dueDateRaw === 'number' && dueDateRaw > 0) {
    dueDateTs = dueDateRaw;
  } else if (dueDateRaw instanceof Date && !isNaN(dueDateRaw.getTime())) {
    dueDateTs = dueDateRaw.getTime() / 1000;
  }
  const dueDateStr = dueDateTs ? formatDate(dueDateTs) : null;
  const isOverdue = !isDone && dueDateTs !== null && isBeforeToday(dueDateTs);

  const hasMeta = (columns.badges && columns.badges.length > 0) || dueDateStr || assignee;

  return (
    <div
      className={`kanban-card${isSelected ? ' kanban-card--selected' : ''}`}
      draggable
      onClick={onClick}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragEnd={onDragEnd}
    >
      <div className="kanban-card__title">{title}</div>
      {subtitle && <div className="kanban-card__subtitle">{subtitle}</div>}
      {hasMeta && (
        <div className="kanban-card__footer">
          <div className="kanban-card__chips">
            {columns.badges?.map(({ key, icon }) => {
              const value = formatCellValue(record[key]);
              if (!value) return null;
              return (
                <span key={key} className="kanban-card__badge">
                  <Icon name={icon} />
                  <span className="kanban-card__chip-label">{value}</span>
                </span>
              );
            })}
            {dueDateStr && (
              <span className={`kanban-card__meta${isOverdue ? ' kanban-card__meta--overdue' : ''}`}>
                <Icon name="calendar_today" />
                <span className="kanban-card__chip-label">{dueDateStr}</span>
              </span>
            )}
          </div>
          {assignee && (
            <span className="kanban-card__user">
              <Avatar fullName={assignee} size="xsmall" />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
