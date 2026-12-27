import './TodoWidget.scss';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon, run, useGrist } from '@lib';
import { DONE, TODAY } from './constants';
import { TodoHeader } from './header/TodoHeader';
import { useStoredState } from './hooks/useStoredState';
import { useTaskActions } from './hooks/useTaskActions';
import { useTaskDrag } from './hooks/useTaskDrag';
import { useTodoData } from './hooks/useTodoData';
import { DraftTask } from './list/DraftTask';
import type { TaskHandlers } from './list/TaskItem';
import { TaskList, TaskListSkeleton } from './list/TaskList';
import { TodoNav } from './nav/TodoNav';
import { countTasks, getProjects, getVisibleTasks, isSection } from './tasks/taskList';
import type { ProjectSort, SortMode, TaskFilter } from './tasks/taskList';

const SORT_MODES: readonly SortMode[] = ['manual', 'priority', 'name'];
const PROJECT_SORTS: readonly ProjectSort[] = ['alpha', 'count'];
const ON_OFF = [true, false] as const;

export function TodoWidget() {
  const { allRecords, setCursorPos, setSelectedRows } = useGrist();
  const { records, projectColors, status } = useTodoData();
  const actions = useTaskActions();

  const [activeFilter, setActiveFilter] = useState<TaskFilter>({ type: 'section', id: TODAY });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [sortMode, setSortMode] = useStoredState<SortMode>('todo-sort-mode', SORT_MODES, 'manual');
  const [projectSort, setProjectSort] = useStoredState<ProjectSort>('todo-project-sort', PROJECT_SORTS, 'alpha');
  const [showDoneToday, setShowDoneToday] = useStoredState<boolean>('todo-show-done', ON_OFF, true);
  const [showDoneProject, setShowDoneProject] = useStoredState<boolean>('todo-show-done-project', ON_OFF, true);

  const isToday = isSection(activeFilter, TODAY);
  const isDoneSection = isSection(activeFilter, DONE);
  const showDone = isToday ? showDoneToday : showDoneProject;

  const counts = useMemo(() => countTasks(records), [records]);
  const projects = useMemo(() => getProjects(records, counts, projectSort), [records, counts, projectSort]);
  const tasks = useMemo(
    () => getVisibleTasks(records, activeFilter, sortMode, showDone),
    [records, activeFilter, sortMode, showDone],
  );

  // ── Selection ──────────────────────────────────────────────────────────────

  const selectTask = useCallback((id: number) => {
    setSelectedId(id);
    run(setCursorPos(id));
    run(setSelectedRows([id]));
  }, [setCursorPos, setSelectedRows]);

  // A new task can only be selected once Grist has sent it back.
  const [createdId, setCreatedId] = useState<number | null>(null);
  useEffect(() => {
    if (createdId === null || !allRecords.some((r) => r.id === createdId)) return;
    setCreatedId(null);
    selectTask(createdId);
  }, [createdId, allRecords, selectTask]);

  const clearSelection = () => {
    setSelectedId(null);
    run(setSelectedRows([]));
  };

  // ── Actions ────────────────────────────────────────────────────────────────

  const createTask = async (name: string) => {
    setCreatedId(await actions.createTask(name, activeFilter, tasks));
  };

  const handlers: TaskHandlers = {
    onSelect: selectTask,
    onToggleDone: (id, done) => run(actions.setDone(id, done)),
    onRename: (id, name) => run(actions.renameTask(id, name)),
    onDelete: (id) => run(actions.deleteTask(id)),
    onFilterChange: setActiveFilter,
  };

  const drag = useTaskDrag({
    onPlace: (id, beforeId, list) => run(actions.placeInList(id, beforeId, list)),
    onMove: (id, target) => run(actions.moveTo(id, target)),
  });

  // ── Render ─────────────────────────────────────────────────────────────────

  const isEmpty = tasks.length === 0 && !draftOpen;

  const addButton = (className: string) => (
    <button className={className} onClick={(e) => { e.stopPropagation(); setDraftOpen(true); }}>
      <Icon name="add" />
      Ajouter une tâche
    </button>
  );

  const renderTasks = () => {
    if (status === 'loading') return <TaskListSkeleton />;
    if (status === 'error') {
      return (
        <div className="todo-widget__empty">
          <p className="todo-widget__empty-text">Impossible de charger les tâches</p>
        </div>
      );
    }
    if (isEmpty) {
      return (
        <div className="todo-widget__empty">
          <Icon name="check_circle" className="todo-widget__empty-icon" />
          <p className="todo-widget__empty-text">{isDoneSection ? 'Aucune tâche terminée' : 'Aucune tâche'}</p>
          {!isDoneSection && addButton('todo-widget__empty-btn')}
        </div>
      );
    }
    return (
      <>
        <TaskList
          tasks={tasks}
          activeFilter={activeFilter}
          projectColors={projectColors}
          selectedId={selectedId}
          canReorder={!isDoneSection && sortMode === 'manual'}
          drag={drag}
          handlers={handlers}
        >
          {draftOpen && <DraftTask onCreate={createTask} onClose={() => setDraftOpen(false)} />}
        </TaskList>
        {!draftOpen && !isDoneSection && addButton('todo-widget__add-task-btn')}
      </>
    );
  };

  return (
    <div className="todo-widget__root">
      <TodoNav
        open={navOpen}
        onClose={() => setNavOpen(false)}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        projects={projects}
        projectColors={projectColors}
        counts={counts}
        projectSort={projectSort}
        onProjectSort={setProjectSort}
        drag={drag}
      />
      <div className="todo-widget__main" onClick={clearSelection}>
        <TodoHeader
          filter={activeFilter}
          projectColors={projectColors}
          sortMode={sortMode}
          onSort={setSortMode}
          showDone={showDone}
          onShowDoneChange={isToday ? setShowDoneToday : setShowDoneProject}
          onOpenNav={() => setNavOpen(true)}
        />
        {renderTasks()}
      </div>
    </div>
  );
}
