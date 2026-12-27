import { useState } from 'react';
import type { HTMLAttributes } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import { Icon, Menu, MenuItem } from '@lib';
import { NAME_COL, PRIORITE_COL, PRIORITY_COLORS } from '../constants';
import type { ProjectColors } from '../hooks/useTodoData';
import { isDone } from '../tasks/taskList';
import type { TaskFilter } from '../tasks/taskList';
import { TaskMeta } from './TaskMeta';
import { TaskName } from './TaskName';

export interface TaskHandlers {
  onSelect: (id: number) => void;
  onToggleDone: (id: number, done: boolean) => void;
  onRename: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onFilterChange: (filter: TaskFilter) => void;
}

interface TaskItemProps {
  record: RowRecord;
  activeFilter: TaskFilter;
  projectColors: ProjectColors;
  isSelected: boolean;
  isDragging: boolean;
  isDropBefore: boolean;
  dragHandlers: Pick<HTMLAttributes<HTMLLIElement>, 'onDragStart' | 'onDragEnd' | 'onDragOver' | 'onDrop'>;
  handlers: TaskHandlers;
}

export function TaskItem({
  record, activeFilter, projectColors, isSelected, isDragging, isDropBefore, dragHandlers, handlers,
}: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { id } = record;
  const done = isDone(record);
  const priority = String(record[PRIORITE_COL] ?? '');
  const priorityColor = PRIORITY_COLORS[priority];

  return (
    <li
      className={[
        'todo-widget__item',
        isDragging ? 'todo-widget__item--dragging' : '',
        isSelected ? 'todo-widget__item--selected' : '',
        isDropBefore ? 'todo-widget__item--drop-before' : '',
        isMenuOpen ? 'todo-widget__item--menu-open' : '',
      ].filter(Boolean).join(' ')}
      draggable={!isEditing}
      onClick={(e) => { e.stopPropagation(); handlers.onSelect(id); }}
      {...dragHandlers}
    >
      <span className="todo-widget__drag-handle" aria-hidden="true">
        <Icon name="drag_indicator" />
      </span>

      <button
        className={`todo-widget__checkbox${done ? ' todo-widget__checkbox--checked' : ''}`}
        style={priorityColor && !done ? { backgroundColor: `${priorityColor}18`, borderColor: priorityColor } : undefined}
        onClick={(e) => { e.stopPropagation(); handlers.onToggleDone(id, !done); }}
        aria-label={done ? 'Marquer comme non terminé' : 'Marquer comme terminé'}
      >
        <Icon name="check" className="todo-widget__checkbox-check" strokeWidth={4} />
        {priority && (
          <Icon name="flag" className="todo-widget__checkbox-flag" style={priorityColor ? { color: priorityColor } : undefined} />
        )}
      </button>

      <div className="todo-widget__content">
        <div className="todo-widget__name-row">
          <TaskName
            name={String(record[NAME_COL] ?? '')}
            isDone={done}
            isEditing={isEditing}
            onEditingChange={setIsEditing}
            onRename={(name) => handlers.onRename(id, name)}
          />
        </div>
        <TaskMeta
          record={record}
          activeFilter={activeFilter}
          projectColors={projectColors}
          onFilterChange={handlers.onFilterChange}
        />
      </div>

      <div className="todo-widget__actions">
        <Menu
          open={isMenuOpen}
          onOpenChange={setIsMenuOpen}
          align="end"
          trigger={
            <button className="todo-widget__action-btn" onClick={(e) => e.stopPropagation()} aria-label="Plus d'options">
              <Icon name="more_horiz" />
            </button>
          }
        >
          <MenuItem icon="delete" danger onSelect={() => handlers.onDelete(id)}>Supprimer</MenuItem>
        </Menu>
      </div>
    </li>
  );
}
