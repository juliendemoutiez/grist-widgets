import './TodoNav.scss';
import type { ReactNode } from 'react';
import { Icon } from '@lib';
import { DONE, SECTIONS } from '../constants';
import type { TaskDrag } from '../hooks/useTaskDrag';
import type { ProjectColors } from '../hooks/useTodoData';
import { filterKey, isSection } from '../tasks/taskList';
import type { ProjectSort, TaskFilter } from '../tasks/taskList';
import { ProjectDot } from './ProjectDot';

interface TodoNavProps {
  /** Narrow screens only: the navigation is always there otherwise. */
  open: boolean;
  onClose: () => void;
  activeFilter: TaskFilter;
  onFilterChange: (filter: TaskFilter) => void;
  projects: string[];
  projectColors: ProjectColors;
  /** Number of tasks per view, keyed by filterKey. */
  counts: Record<string, number>;
  projectSort: ProjectSort;
  onProjectSort: (sort: ProjectSort) => void;
  drag: TaskDrag;
}

export function TodoNav({
  open, onClose, activeFilter, onFilterChange, projects, projectColors, counts, projectSort, onProjectSort, drag,
}: TodoNavProps) {
  const renderItem = (target: TaskFilter, marker: ReactNode) => {
    const key = filterKey(target);
    const canDrop = !isSection(target, DONE);
    return (
      <button
        key={key}
        className={[
          'todo-widget__nav-item',
          key === filterKey(activeFilter) ? 'todo-widget__nav-item--active' : '',
          key === drag.navTargetKey ? 'todo-widget__nav-item--drag-over' : '',
        ].filter(Boolean).join(' ')}
        onClick={() => { onFilterChange(target); onClose(); }}
        onDragOver={canDrop ? (e) => drag.onDragOverNav(e, target) : undefined}
        onDragLeave={canDrop ? drag.onDragLeaveNav : undefined}
        onDrop={canDrop ? (e) => drag.onDropOnNav(e, target) : undefined}
      >
        {marker}
        <span className="todo-widget__nav-item-label">{target.id}</span>
        {counts[key] > 0 && <span className="todo-widget__nav-count">{counts[key]}</span>}
      </button>
    );
  };

  return (
    <>
      {open && <div className="todo-widget__nav-overlay" onClick={onClose} />}
      <nav className={`todo-widget__nav${open ? ' todo-widget__nav--open' : ''}`}>
        {SECTIONS.map(({ id, icon }) => renderItem({ type: 'section', id }, <Icon name={icon} />))}

        {projects.length > 0 && (
          <>
            <span className="todo-widget__nav-label">
              Mes projets
              <button
                className="todo-widget__nav-sort-btn"
                title={projectSort === 'alpha' ? 'Trier par nombre de tâches' : 'Trier alphabétiquement'}
                onClick={() => onProjectSort(projectSort === 'alpha' ? 'count' : 'alpha')}
              >
                <Icon name={projectSort === 'alpha' ? 'sort_by_alpha' : 'filter_list'} />
              </button>
            </span>
            {projects.map((name) => renderItem(
              { type: 'project', id: name },
              <ProjectDot color={projectColors.get(name)} className="todo-widget__nav-dot" />,
            ))}
          </>
        )}
      </nav>
    </>
  );
}
