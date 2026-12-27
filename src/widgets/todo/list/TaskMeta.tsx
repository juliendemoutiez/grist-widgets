import { Fragment } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import { decodeChoiceList, Icon, parseSubtasks } from '@lib';
import { DUE_COL, ETIQUETTES_COL, LISTE_COL, PROJET_COL, sectionIcon, SUBTASKS_COL, TODAY, UPCOMING } from '../constants';
import type { ProjectColors } from '../hooks/useTodoData';
import { dueStatus, formatDueDate, parseDueDate } from '../tasks/dueDate';
import { isDone } from '../tasks/taskList';
import type { TaskFilter } from '../tasks/taskList';

interface TaskMetaProps {
  record: RowRecord;
  activeFilter: TaskFilter;
  projectColors: ProjectColors;
  onFilterChange: (filter: TaskFilter) => void;
}

/** Second line of a task: due date, tags, subtasks, section and project. */
export function TaskMeta({ record, activeFilter, projectColors, onFilterChange }: TaskMetaProps) {
  const dueDate = parseDueDate(record[DUE_COL]);
  const tags = decodeChoiceList(record[ETIQUETTES_COL]);
  const subtasks = parseSubtasks(record[SUBTASKS_COL]);
  const subtasksDone = subtasks.filter((t) => t.done).length;
  const project = String(record[PROJET_COL] ?? '');
  const projectColor = projectColors.get(project);
  const liste = record[LISTE_COL];

  return (
    <div className="todo-widget__meta">
      <div className="todo-widget__meta-left">
        {dueDate && (
          <div className={`todo-widget__due todo-widget__due--${isDone(record) ? 'done' : dueStatus(dueDate)}`}>
            <Icon name="calendar_today" />
            {formatDueDate(dueDate)}
          </div>
        )}
        {tags.length > 0 && (
          <div className="todo-widget__tags">
            <Icon name="sell" />
            <span className="todo-widget__tags-text">
              {tags.map((tag, i) => (
                <Fragment key={tag}>
                  {i > 0 && ', '}
                  <span
                    className="todo-widget__tag-link"
                    onClick={(e) => { e.stopPropagation(); onFilterChange({ type: 'tag', id: tag }); }}
                  >{tag}</span>
                </Fragment>
              ))}
            </span>
          </div>
        )}
        {subtasks.length > 0 && (
          <div className={`todo-widget__subtasks-badge${subtasksDone === subtasks.length ? ' todo-widget__subtasks-badge--done' : ''}`}>
            <Icon name="checklist" />
            <span>{subtasksDone}/{subtasks.length}</span>
          </div>
        )}
      </div>
      {project && (
        <div className="todo-widget__chips-group">
          {activeFilter.type === 'project' && (liste === TODAY || liste === UPCOMING) && (
            <span className="todo-widget__liste-chip" title={liste}>
              <Icon name={sectionIcon(liste)} />
            </span>
          )}
          <span
            className="todo-widget__projet-chip"
            style={projectColor ? { backgroundColor: projectColor.fill, color: projectColor.text } : undefined}
            onClick={(e) => { e.stopPropagation(); onFilterChange({ type: 'project', id: project }); }}
          >{project}</span>
        </div>
      )}
    </div>
  );
}
