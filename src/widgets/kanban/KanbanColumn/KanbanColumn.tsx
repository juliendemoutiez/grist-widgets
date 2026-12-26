import './KanbanColumn.scss';
import type { RowRecord } from 'grist-plugin-api';
import type { KanbanColumns } from '../types';
import { KanbanCard } from '../KanbanCard/KanbanCard';

interface KanbanColumnProps {
  status: string;
  cards: RowRecord[];
  columns: KanbanColumns;
  selectedId: number | null;
  isDone?: boolean;
  isDragOver?: boolean;
  onCardClick: (id: number) => void;
  onDragStart: (id: number) => void;
  onDragOver?: () => void;
  onDragLeave?: () => void;
  /** Without it, the column does not accept cards. */
  onDrop?: () => void;
  onDragEnd: () => void;
}

export function KanbanColumn({
  status,
  cards,
  columns,
  selectedId,
  isDone = false,
  isDragOver = false,
  onCardClick,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}: KanbanColumnProps) {
  return (
    <div
      className={`kanban-column${isDragOver ? ' kanban-column--drag-over' : ''}`}
      onDragOver={onDrop && ((e) => { e.preventDefault(); onDragOver?.(); })}
      onDragLeave={(e) => {
        // Also fires when moving between elements inside the column: ignore those.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onDragLeave?.();
      }}
      onDrop={onDrop && ((e) => { e.preventDefault(); onDrop(); })}
    >
      <div className="kanban-column__header">
        <span className="kanban-column__title">{status}</span>
        <span className="kanban-column__count">{cards.length}</span>
      </div>
      <div className="kanban-column__cards">
        {cards.map((card) => (
          <KanbanCard
            key={card.id}
            record={card}
            columns={columns}
            isDone={isDone}
            isSelected={card.id === selectedId}
            onClick={() => onCardClick(card.id)}
            onDragStart={() => onDragStart(card.id)}
            onDragEnd={onDragEnd}
          />
        ))}
      </div>
    </div>
  );
}
