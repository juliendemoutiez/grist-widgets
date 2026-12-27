import './NotesWidget.scss';
import { useMemo, useEffect, useRef, useCallback, useState } from 'react';
import { Icon, run, useGrist } from '@lib';
import {
  TITLE_COL, CONTENT_COL, ICON_COL, STATUS_COL, IS_EXPANDED_COL, S_ARCHIVED, S_DELETED,
} from './constants';
import {
  buildChildrenMap, collectSubtree, getArchivedRoots, getDailyNotes, getRoots, getTreeChildren,
} from './nav/noteTree';
import { useNoteActions } from './hooks/useNoteActions';
import { useNoteDrag } from './nav/useNoteDrag';
import { useSaveStatus } from './hooks/useSaveStatus';
import type { SaveStatus } from './hooks/useSaveStatus';
import { NotesSidebar } from './nav/NotesSidebar';
import type { NotesView } from './nav/NotesSidebar';
import type { NavTreeState, NavTreeHandlers } from './nav/NavItem';
import { ItemEditor } from './editor/ItemEditor';

const SAVE_STATUS: Record<Exclude<SaveStatus, 'idle'>, { icon: string; label: string }> = {
  saving: { icon: 'sync',         label: 'Enregistrement…' },
  saved:  { icon: 'check_circle', label: 'Enregistré'      },
  error:  { icon: 'close',        label: 'Non enregistré'  },
};

// ─── Main widget ──────────────────────────────────────────────────────────────

export function NotesWidget() {
  const { allRecords, record, updateLinkedRecord, setCursorPos, setSelectedRows, fetchCurrentTable } = useGrist();

  const [activeView, setActiveView]   = useState<NotesView>('notes');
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

  // ── JSX ────────────────────────────────────────────────────────────────────

  return (
    <div className="notes__root">
      <NotesSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        view={activeView}
        onViewChange={setActiveView}
        roots={rootItems}
        dailyNotes={dailyItems}
        archivedRoots={archivedRootItems}
        childrenMap={childrenMap}
        ts={ts}
        th={th}
        onOpenDaily={() => run(openDaily())}
      />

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
