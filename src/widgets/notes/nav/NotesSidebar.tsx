import './NotesSidebar.scss';
import type { RowRecord } from 'grist-plugin-api';
import { Icon, Tooltip } from '@lib';
import { ArchivedItem } from './ArchivedItem';
import { DailyItem } from './DailyItem';
import { NavDropEnd, NavItem } from './NavItem';
import type { NavTreeHandlers, NavTreeState } from './NavItem';
import type { ChildrenMap } from './noteTree';

export type NotesView = 'notes' | 'daily' | 'archive';

const VIEWS: { id: NotesView; label: string; icon: string }[] = [
  { id: 'notes',   label: 'Notes',        icon: 'description'        },
  { id: 'daily',   label: 'Daily stream', icon: 'calendar_view_week' },
  { id: 'archive', label: 'Archive',      icon: 'inventory_2'        },
];

interface NotesSidebarProps {
  /** Narrow screens only: the sidebar is always there otherwise. */
  open: boolean;
  onClose: () => void;
  view: NotesView;
  onViewChange: (view: NotesView) => void;
  roots: RowRecord[];
  dailyNotes: RowRecord[];
  archivedRoots: RowRecord[];
  childrenMap: ChildrenMap;
  ts: NavTreeState;
  th: NavTreeHandlers;
  onOpenDaily: () => void;
}

export function NotesSidebar({
  open, onClose, view, onViewChange, roots, dailyNotes, archivedRoots, childrenMap, ts, th, onOpenDaily,
}: NotesSidebarProps) {
  const renderList = () => {
    if (view === 'daily') {
      if (dailyNotes.length === 0) return <div className="notes__empty-list">Aucune note daily</div>;
      return dailyNotes.map((item) => (
        <DailyItem key={item.id} item={item} isActive={ts.selectedId === item.id} onSelect={() => th.onSelect(item.id)} />
      ));
    }
    if (view === 'archive') {
      if (archivedRoots.length === 0) return <div className="notes__empty-list">Aucun élément archivé</div>;
      return archivedRoots.map((item) => <ArchivedItem key={item.id} item={item} childrenMap={childrenMap} ts={ts} th={th} />);
    }
    if (roots.length === 0) return <div className="notes__empty-list">Aucune note</div>;
    return (
      <>
        {roots.map((item) => <NavItem key={item.id} item={item} group={roots} groupKey="root" ts={ts} th={th} />)}
        <NavDropEnd groupKey="root" list={roots} ts={ts} th={th} />
      </>
    );
  };

  return (
    <>
      {open && <div className="notes__nav-overlay" onClick={onClose} />}
      <aside className={`notes__sidebar${open ? ' notes__sidebar--open' : ''}`}>
        <div className="notes__notes-section">
          <div className="notes__nav-section-header">
            <span className="notes__nav-section-label">{VIEWS.find((v) => v.id === view)?.label}</span>
            {view === 'notes' && (
              <button className="notes__nav-section-btn" onClick={() => th.onNewNote()} title="Nouvelle note">
                <Icon name="add" />
              </button>
            )}
            {view === 'daily' && (
              <button className="notes__nav-section-btn" onClick={onOpenDaily} title="Nouvelle daily note">
                <Icon name="add" />
              </button>
            )}
          </div>
          {renderList()}
        </div>

        <div className="notes__view-tabs">
          {VIEWS.map(({ id, label, icon }) => (
            <Tooltip key={id} label={label}>
              <button
                className={`notes__view-tab${view === id ? ' notes__view-tab--active' : ''}`}
                onClick={() => onViewChange(id)}
                aria-label={label}
              >
                <Icon name={icon} />
              </button>
            </Tooltip>
          ))}
          <button className="notes__daily-create-btn" onClick={onOpenDaily} title="Nouvelle daily note">
            <Icon name="calendar_today" />
          </button>
        </div>
      </aside>
    </>
  );
}
