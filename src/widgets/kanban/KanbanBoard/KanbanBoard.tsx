import './KanbanBoard.scss';
import { useRef, useState } from 'react';
import { Icon, useGrist } from '@lib';
import { KanbanColumn } from '../KanbanColumn/KanbanColumn';
import type { KanbanColumns } from '../types';

interface KanbanBoardProps {
  statuses: readonly string[];
  doneStatuses?: readonly string[];
  columns: KanbanColumns;
}

export function KanbanBoard({ statuses, doneStatuses, columns }: KanbanBoardProps) {
  const { allRecords: records, record: selectedRecord, updateLinkedRecord, setCursorPos } = useGrist();

  const dragRef = useRef<{ id: number; fromStatus: string | null } | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [moveFailed, setMoveFailed] = useState(false);

  const boardColumns = statuses.map((status) => ({
    status,
    cards: records.filter((r) => r[columns.status] === status),
  }));
  // Empty or unlisted statuses would otherwise vanish from the board without a trace.
  const otherCards = records.filter((r) => !statuses.includes(r[columns.status] as string));

  const handleDragStart = (id: number, fromStatus: string | null) => {
    dragRef.current = { id, fromStatus };
  };

  const handleDrop = async (toStatus: string) => {
    const info = dragRef.current;
    dragRef.current = null;
    setDragOverStatus(null);
    if (!info || info.fromStatus === toStatus) return;
    setMoveFailed(false);
    try {
      await updateLinkedRecord(info.id, { [columns.status]: toStatus });
    } catch (err) {
      console.error('[Kanban] move failed:', err);
      setMoveFailed(true);
    }
  };

  const handleDragEnd = () => {
    dragRef.current = null;
    setDragOverStatus(null);
  };

  return (
    <div className="kanban-board">
      {boardColumns.map(({ status, cards }) => (
        <KanbanColumn
          key={status}
          status={status}
          cards={cards}
          columns={columns}
          isDone={doneStatuses?.includes(status) ?? false}
          selectedId={selectedRecord?.id ?? null}
          isDragOver={dragOverStatus === status}
          onCardClick={(id) => setCursorPos(id)}
          onDragStart={(id) => handleDragStart(id, status)}
          onDragOver={() => setDragOverStatus(status)}
          onDragLeave={() => setDragOverStatus(null)}
          onDrop={() => handleDrop(status)}
          onDragEnd={handleDragEnd}
        />
      ))}
      {otherCards.length > 0 && (
        <KanbanColumn
          status="Sans statut / Autre"
          cards={otherCards}
          columns={columns}
          selectedId={selectedRecord?.id ?? null}
          onCardClick={(id) => setCursorPos(id)}
          onDragStart={(id) => handleDragStart(id, null)}
          onDragEnd={handleDragEnd}
        />
      )}
      {moveFailed && (
        <div className="kanban-board__error" role="alert">
          <span>La carte n'a pas pu être déplacée. Vérifiez vos droits de modification, puis réessayez.</span>
          <button type="button" onClick={() => setMoveFailed(false)} aria-label="Fermer">
            <Icon name="close" />
          </button>
        </div>
      )}
    </div>
  );
}
