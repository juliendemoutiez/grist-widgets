import './KanbanBoard.scss';
import { useRef, useState } from 'react';
import { useGrist } from '@lib';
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
    try {
      await updateLinkedRecord(info.id, { [columns.status]: toStatus });
    } catch { /* reported by GristProvider; the card stays where it was */ }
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
    </div>
  );
}
