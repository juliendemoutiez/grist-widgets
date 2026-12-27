import './TaskList.scss';
import type { ReactNode } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import type { TaskDrag } from '../hooks/useTaskDrag';
import type { ProjectColors } from '../hooks/useTodoData';
import type { TaskFilter } from '../tasks/taskList';
import { TaskItem } from './TaskItem';
import type { TaskHandlers } from './TaskItem';

interface TaskListProps {
  tasks: RowRecord[];
  activeFilter: TaskFilter;
  projectColors: ProjectColors;
  selectedId: number | null;
  /** Whether tasks can be dropped in the list. They can always be dragged to the navigation. */
  canReorder: boolean;
  drag: TaskDrag;
  handlers: TaskHandlers;
  /** Rows shown after the tasks. */
  children?: ReactNode;
}

export function TaskList({
  tasks, activeFilter, projectColors, selectedId, canReorder, drag, handlers, children,
}: TaskListProps) {
  return (
    <>
      <ul className="todo-widget__list">
        {tasks.map((record, index) => (
          <TaskItem
            key={record.id}
            record={record}
            activeFilter={activeFilter}
            projectColors={projectColors}
            isSelected={selectedId === record.id}
            isDragging={drag.draggingId === record.id}
            isDropBefore={drag.dropBeforeId === record.id}
            dragHandlers={{
              onDragStart: (e) => drag.onDragStart(e, record.id),
              onDragEnd: drag.onDragEnd,
              onDragOver: canReorder ? (e) => drag.onDragOverTask(e, index, tasks) : undefined,
              onDrop: canReorder ? (e) => drag.onDropInList(e, tasks) : undefined,
            }}
            handlers={handlers}
          />
        ))}
        {children}
      </ul>
      {drag.dropBeforeId === 'end' && <div className="todo-widget__list-end" aria-hidden="true" />}
    </>
  );
}

const SKELETON_WIDTHS = [60, 45, 75, 50, 65];

export function TaskListSkeleton() {
  return (
    <ul className="todo-widget__list">
      {SKELETON_WIDTHS.map((width) => (
        <li key={width} className="todo-widget__skeleton-item">
          <span className="todo-widget__skeleton-checkbox" />
          <span className="todo-widget__skeleton-line" style={{ width: `${width}%` }} />
        </li>
      ))}
    </ul>
  );
}
