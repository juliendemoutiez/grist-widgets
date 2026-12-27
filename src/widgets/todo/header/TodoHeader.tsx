import './TodoHeader.scss';
import { Icon, Menu, MenuCheckItem } from '@lib';
import { sectionIcon, TODAY } from '../constants';
import type { ProjectColors } from '../hooks/useTodoData';
import { ProjectDot } from '../nav/ProjectDot';
import { isSection } from '../tasks/taskList';
import type { SortMode, TaskFilter } from '../tasks/taskList';

const SORT_OPTIONS: { mode: SortMode; label: string; icon: string }[] = [
  { mode: 'manual', label: 'Manuel', icon: 'drag_indicator' },
  { mode: 'priority', label: 'Priorité', icon: 'flag' },
  { mode: 'name', label: 'Nom', icon: 'sort_by_alpha' },
];

interface TodoHeaderProps {
  filter: TaskFilter;
  projectColors: ProjectColors;
  sortMode: SortMode;
  onSort: (mode: SortMode) => void;
  showDone: boolean;
  onShowDoneChange: (show: boolean) => void;
  onOpenNav: () => void;
}

export function TodoHeader({
  filter, projectColors, sortMode, onSort, showDone, onShowDoneChange, onOpenNav,
}: TodoHeaderProps) {
  const isToday = isSection(filter, TODAY);
  const sortLabel = SORT_OPTIONS.find((o) => o.mode === sortMode)?.label;

  return (
    <div className="todo-widget__header">
      <button className="todo-widget__nav-toggle" onClick={(e) => { e.stopPropagation(); onOpenNav(); }} aria-label="Menu">
        <Icon name="menu" />
      </button>

      <h1 className="todo-widget__title">
        {filter.type === 'section' && <Icon name={sectionIcon(filter.id)} className="todo-widget__title-icon" />}
        {filter.type === 'tag' && <Icon name="sell" className="todo-widget__title-icon todo-widget__title-icon--tag" />}
        {filter.type === 'project' && (
          <ProjectDot color={projectColors.get(filter.id)} className="todo-widget__title-dot" />
        )}
        <span className="todo-widget__title-label">{filter.id}</span>
      </h1>

      <div className="todo-widget__header-actions" onClick={(e) => e.stopPropagation()}>
        <Menu
          align="end"
          trigger={
            <button className="todo-widget__header-btn" aria-label="Trier" title={`Tri : ${sortLabel}`}>
              <Icon name="swap_vert" />
              {sortMode !== 'manual' && <span className="todo-widget__sort-label">{sortLabel}</span>}
            </button>
          }
        >
          {SORT_OPTIONS.map(({ mode, label, icon }) => (
            <MenuCheckItem key={mode} icon={icon} checked={mode === sortMode} onSelect={() => onSort(mode)}>
              {label}
            </MenuCheckItem>
          ))}
        </Menu>

        {(isToday || filter.type !== 'section') && (
          <Menu
            align="end"
            trigger={
              <button className="todo-widget__header-btn" aria-label="Options">
                <Icon name="more_horiz" />
              </button>
            }
          >
            <MenuCheckItem variant="switch" checked={showDone} onSelect={() => onShowDoneChange(!showDone)}>
              {isToday ? "Afficher les tâches terminées aujourd'hui" : 'Afficher les tâches terminées'}
            </MenuCheckItem>
          </Menu>
        )}
      </div>
    </div>
  );
}
