import './notes.scss';
import React, { useMemo, useEffect, useRef, useCallback, useState } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import { gristTsToDate, Icon, Tooltip, useGrist } from '@lib';
import {
  TITLE_COL, CONTENT_COL, ICON_COL, TYPE_COL, STATUS_COL, CREATED_COL, IS_EXPANDED_COL,
  T_NOTE, S_ARCHIVED, S_DELETED, itemIcon,
} from './constants';
import {
  buildChildrenMap, collectSubtree, getArchivedChildren, getArchivedRoots, getDailyNotes, getRoots, getTreeChildren,
} from './nav/noteTree';
import { useNoteActions } from './hooks/useNoteActions';
import { useNoteDrag } from './nav/useNoteDrag';
import { useSaveStatus } from './hooks/useSaveStatus';
import type { SaveStatus } from './hooks/useSaveStatus';
import { NavItem, NavDropEnd } from './nav/NavItem';
import type { NavTreeState, NavTreeHandlers } from './nav/NavItem';
import { ItemEditor } from './editor/ItemEditor';

// ─── Static views ─────────────────────────────────────────────────────────────

const STATIC_VIEWS = [
  { id: 'notes'   as const, label: 'Notes',         icon: 'description'        },
  { id: 'daily'   as const, label: 'Daily stream',  icon: 'calendar_view_week' },
  { id: 'archive' as const, label: 'Archive',       icon: 'inventory_2'        },
];
type ViewId = typeof STATIC_VIEWS[number]['id'];

const SAVE_STATUS: Record<Exclude<SaveStatus, 'idle'>, { icon: string; label: string }> = {
  saving: { icon: 'sync',         label: 'Enregistrement…' },
  saved:  { icon: 'check_circle', label: 'Enregistré'      },
  error:  { icon: 'close',        label: 'Non enregistré'  },
};

function formatDay(value: unknown): string {
  const d = gristTsToDate(value);
  if (!d) return '';
  const now = new Date();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Run an action from an event handler. GristProvider has already reported a failed write. */
function run(action: Promise<unknown>) {
  action.catch(() => {});
}

// ─── Main widget ──────────────────────────────────────────────────────────────

export function NotesWidget() {
  const { allRecords, record, updateLinkedRecord, setCursorPos, setSelectedRows, fetchCurrentTable } = useGrist();

  const [activeView, setActiveView]   = useState<ViewId>('notes');
  const [selectedId, setSelectedId]   = useState<number | null>(null);
  // Asks the editor of one note to focus its end; a new key repeats the request.
  const [focusEnd, setFocusEnd]       = useState<{ id: number; key: number } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpenId, setMenuOpenId]   = useState<number | null>(null);
  const { saveStatus, trackSave }     = useSaveStatus();

  // Follow the row selected in Grist
  const recordId = record?.id;
  useEffect(() => {
    if (!recordId) return;
    setSelectedId(recordId);
    setFocusEnd((prev) => (prev?.id === recordId ? prev : null));
  }, [recordId]);

  // ── Expanded folders ───────────────────────────────────────────────────────
  // Initialized once via fetchCurrentTable (which returns ALL columns, including hidden ones
  // that onRecords/allRecords omits), then updated optimistically.

  const [expandedFolders, setExpandedFolders] = useState<Set<number>>(() => new Set());
  const expandedInitRef = useRef(false);
  useEffect(() => {
    if (expandedInitRef.current) return;
    expandedInitRef.current = true;
    fetchCurrentTable()
      .then((rows) => setExpandedFolders(new Set(rows.filter((r) => r[IS_EXPANDED_COL]).map((r) => r.id))))
      .catch(() => {});
  }, [fetchCurrentTable]);

  const setExpanded = (id: number, expanded: boolean) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (expanded) next.add(id); else next.delete(id);
      return next;
    });
    // Silent: a reader without write access may still unfold notes.
    run(updateLinkedRecord(id, { [IS_EXPANDED_COL]: expanded }, { silent: true }));
  };

  // ── Derived data ───────────────────────────────────────────────────────────

  const childrenMap       = useMemo(() => buildChildrenMap(allRecords), [allRecords]);
  const rootItems         = useMemo(() => getRoots(allRecords), [allRecords]);
  const dailyItems        = useMemo(() => getDailyNotes(allRecords), [allRecords]);
  const archivedRootItems = useMemo(() => getArchivedRoots(allRecords), [allRecords]);
  const treeChildren      = useCallback((id: number) => getTreeChildren(childrenMap, id), [childrenMap]);
  const selectedRecord    = useMemo(() => allRecords.find((r) => r.id === selectedId) ?? null, [allRecords, selectedId]);

  // ── Actions ────────────────────────────────────────────────────────────────

  const actions = useNoteActions(allRecords, rootItems, childrenMap);

  const selectNote = async (id: number, atEnd = false) => {
    setSelectedId(id);
    setFocusEnd((prev) => (atEnd ? { id, key: (prev?.key ?? 0) + 1 } : null));
    setSidebarOpen(false);
    await setCursorPos(id);
    await setSelectedRows([id]);
  };

  const createNote = async (parentId?: number) => {
    const id = await actions.createNote(parentId);
    if (parentId) setExpanded(parentId, true);
    await selectNote(id);
  };

  const openDaily = async () => {
    setActiveView('daily');
    const { id, existed } = await actions.openDaily();
    await selectNote(id, existed);
  };

  const changeStatus = async (id: number, status: string) => {
    setMenuOpenId(null);
    await actions.setStatus(id, status);
    const affected = collectSubtree(childrenMap, id);
    setSelectedId((current) => (current !== null && affected.includes(current) ? null : current));
  };

  const saveField = (id: number, colId: string) => (value: string) =>
    trackSave(() => updateLinkedRecord(id, { [colId]: value }));

  const drag = useNoteDrag(allRecords, childrenMap, {
    onPlace: (id, beforeId, list, parentId) => run(actions.placeInList(id, beforeId, list, parentId)),
    onMoveUnder: (id, parentId) => run(actions.moveUnder(id, parentId).then(() => {
      if (parentId) setExpanded(parentId, true);
    })),
  });

  // ── Nav tree context objects ────────────────────────────────────────────────

  const ts: NavTreeState = { selectedId, expandedFolders, menuOpenId, treeChildren, ...drag.state };

  const th: NavTreeHandlers = {
    ...drag.handlers,
    onSelect:       (id) => run(selectNote(id)),
    onNewNote:      (parentId) => run(createNote(parentId)),
    onExpandToggle: (id) => setExpanded(id, !expandedFolders.has(id)),
    onMenuOpen:     setMenuOpenId,
    onMenuClose:    () => setMenuOpenId(null),
    onArchive:      (id) => run(changeStatus(id, S_ARCHIVED)),
    onDelete:       (id) => run(changeStatus(id, S_DELETED)),
  };

  // ── Render helpers ─────────────────────────────────────────────────────────

  const renderArchivedItem = (item: RowRecord, depth = 0): React.ReactNode => {
    const isActive    = selectedId === item.id;
    const isExpanded  = expandedFolders.has(item.id);
    const children    = getArchivedChildren(childrenMap, item.id);
    const hasChildren = children.length > 0;
    return (
      <React.Fragment key={item.id}>
        <div
          className={['notes__nav-item', 'notes__nav-item--no-actions', isActive ? 'notes__nav-item--active' : '', hasChildren ? 'notes__nav-item--has-children' : ''].filter(Boolean).join(' ')}
          style={depth > 0 ? { paddingLeft: `${0.75 + depth * 0.75}rem` } : undefined}
          onClick={() => run(selectNote(item.id))}
        >
          <span
            className="notes__nav-icon-wrap"
            onClick={hasChildren ? (e) => {
              e.stopPropagation();
              setExpanded(item.id, !expandedFolders.has(item.id));
            } : undefined}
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
          <span className="notes__nav-label">{String(item[TITLE_COL] ?? '') || 'Sans titre'}</span>
        </div>
        {hasChildren && isExpanded && children.map((child) => renderArchivedItem(child, depth + 1))}
      </React.Fragment>
    );
  };

  const renderFlatItem = (item: RowRecord, subtitle?: string) => (
    <div
      key={item.id}
      className={`notes__nav-item${selectedId === item.id ? ' notes__nav-item--active' : ''}`}
      onClick={() => run(selectNote(item.id))}
    >
      <Icon name={itemIcon(String(item[TYPE_COL] ?? T_NOTE))} className="notes__nav-icon" />
      <div className="notes__nav-flat-meta">
        <span className="notes__nav-label">{String(item[TITLE_COL] ?? '') || 'Sans titre'}</span>
        {subtitle && <span className="notes__nav-subtitle">{subtitle}</span>}
      </div>
    </div>
  );

  const renderNotesContent = () => {
    if (activeView === 'daily') {
      if (dailyItems.length === 0) return <div className="notes__empty-list">Aucune note daily</div>;
      return <>{dailyItems.map((r) => renderFlatItem(r, formatDay(r[CREATED_COL])))}</>;
    }
    if (activeView === 'archive') {
      if (archivedRootItems.length === 0) return <div className="notes__empty-list">Aucun élément archivé</div>;
      return <>{archivedRootItems.map((r) => renderArchivedItem(r))}</>;
    }
    if (rootItems.length === 0) return <div className="notes__empty-list">Aucune note</div>;
    return (
      <>
        {rootItems.map((item) => (
          <NavItem key={item.id} item={item} group={rootItems} groupKey="root" ts={ts} th={th} />
        ))}
        <NavDropEnd groupKey="root" list={rootItems} ts={ts} th={th} />
      </>
    );
  };

  // ── JSX ────────────────────────────────────────────────────────────────────

  return (
    <div className="notes__root">
      {sidebarOpen && <div className="notes__nav-overlay" onClick={() => setSidebarOpen(false)} />}
      <aside className={`notes__sidebar${sidebarOpen ? ' notes__sidebar--open' : ''}`}>

        <div className="notes__notes-section">
          <div className="notes__nav-section-header">
            <span className="notes__nav-section-label">
              {STATIC_VIEWS.find((v) => v.id === activeView)?.label}
            </span>
            {activeView === 'notes' && (
              <button className="notes__nav-section-btn" onClick={() => run(createNote())} title="Nouvelle note">
                <Icon name="add" />
              </button>
            )}
            {activeView === 'daily' && (
              <button className="notes__nav-section-btn" onClick={() => run(openDaily())} title="Nouvelle daily note">
                <Icon name="add" />
              </button>
            )}
          </div>
          {renderNotesContent()}
        </div>

        <div className="notes__view-tabs">
          {STATIC_VIEWS.map((view) => (
            <Tooltip key={view.id} label={view.label}>
              <button
                className={`notes__view-tab${activeView === view.id ? ' notes__view-tab--active' : ''}`}
                onClick={() => setActiveView(view.id)}
                aria-label={view.label}
              >
                <Icon name={view.icon} />
              </button>
            </Tooltip>
          ))}
          <button className="notes__daily-create-btn" onClick={() => run(openDaily())} title="Nouvelle daily note">
            <Icon name="calendar_today" />
          </button>
        </div>

      </aside>

      <main className="notes__main">
        {saveStatus !== 'idle' && (
          <div className={`notes__save-status notes__save-status--${saveStatus}`}>
            <Icon name={SAVE_STATUS[saveStatus].icon} />
            {SAVE_STATUS[saveStatus].label}
          </div>
        )}
        {selectedRecord ? (
          <ItemEditor
            key={selectedRecord.id}
            item={selectedRecord}
            allRecords={allRecords}
            onSaveTitle={saveField(selectedRecord.id, TITLE_COL)}
            onSaveContent={saveField(selectedRecord.id, CONTENT_COL)}
            onSaveIcon={saveField(selectedRecord.id, ICON_COL)}
            onNavigate={(id) => run(selectNote(id))}
            onOpenSidebar={() => setSidebarOpen(true)}
            focusEndKey={focusEnd?.id === selectedRecord.id ? focusEnd.key : 0}
            isArchived={selectedRecord[STATUS_COL] === S_ARCHIVED}
            isDeleted={selectedRecord[STATUS_COL] === S_DELETED}
          />
        ) : (
          <div className="notes__no-selection">
            <button className="notes__nav-toggle notes__nav-toggle--no-selection" onClick={() => setSidebarOpen(true)} aria-label="Menu">
              <Icon name="menu" />
            </button>
            <Icon name="edit_note" className="notes__no-selection-icon" />
            <p>Sélectionnez une note ou créez-en une nouvelle</p>
            <button className="notes__create-btn" onClick={() => run(createNote())}>
              <Icon name="add" />
              Nouvelle note
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
