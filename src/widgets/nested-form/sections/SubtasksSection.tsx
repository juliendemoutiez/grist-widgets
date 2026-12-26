import './SubtasksSection.scss';
import { useState, useEffect, useRef } from 'react';
import type React from 'react';
import { Icon } from '@lib';

interface Subtask { text: string; done: boolean; }

function parse(raw: unknown): Subtask[] {
  try {
    const parsed = JSON.parse(typeof raw === 'string' ? raw : '[]');
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return [];
}

interface SubtasksSectionProps {
  /** JSON-encoded list of subtasks. */
  value: unknown;
  onChange: (value: string) => void;
  title?: string;
  icon?: string;
  readOnly?: boolean;
}

export function SubtasksSection({ value, onChange, title = 'Sous-tâches', icon = 'checklist', readOnly }: SubtasksSectionProps) {
  const subtasks = parse(value);
  const [newText, setNewText] = useState('');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dropIndicatorIdx, setDropIndicatorIdx] = useState<number | null>(null);
  const newInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingIdx !== null) editInputRef.current?.focus();
  }, [editingIdx]);

  const save = (list: Subtask[]) => onChange(JSON.stringify(list));

  const handleToggle = (idx: number) => {
    const next = subtasks.map((t, i) => i === idx ? { ...t, done: !t.done } : t);
    save(next);
  };

  const handleDelete = (idx: number) => {
    const next = subtasks.filter((_, i) => i !== idx);
    save(next);
    if (editingIdx === idx) setEditingIdx(null);
  };

  const startEdit = (idx: number) => {
    setEditingIdx(idx);
    setEditValue(subtasks[idx].text);
  };

  const commitEdit = (idx: number, value: string) => {
    const text = value.trim();
    setEditingIdx(null);
    if (!text) {
      const next = subtasks.filter((_, i) => i !== idx);
      save(next);
    } else {
      const next = subtasks.map((t, i) => i === idx ? { ...t, text } : t);
      save(next);
    }
  };

  const handleAdd = () => {
    const text = newText.trim();
    if (!text) return;
    const next = [...subtasks, { text, done: false }];
    setNewText('');
    save(next);
    setTimeout(() => newInputRef.current?.focus(), 0);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (draggingIdx === null) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDropIndicatorIdx(e.clientY < rect.top + rect.height / 2 ? idx : idx + 1);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggingIdx === null || dropIndicatorIdx === null) { setDraggingIdx(null); setDropIndicatorIdx(null); return; }
    const list = [...subtasks];
    const [item] = list.splice(draggingIdx, 1);
    const at = dropIndicatorIdx > draggingIdx ? dropIndicatorIdx - 1 : dropIndicatorIdx;
    list.splice(at, 0, item);
    save(list);
    setDraggingIdx(null); setDropIndicatorIdx(null);
  };

  const handleDragEnd = () => { setDraggingIdx(null); setDropIndicatorIdx(null); };

  return (
    <div className="subtasks-field">
      <div className="subtasks-field__header">
        <Icon name={icon} />
        <span>{title}</span>
      </div>

      {subtasks.map((task, idx) => (
        <div
          key={idx}
          className={[
            'subtasks-field__item',
            draggingIdx === idx ? 'subtasks-field__item--dragging' : '',
            dropIndicatorIdx === idx ? 'subtasks-field__item--drop-before' : '',
          ].filter(Boolean).join(' ')}
          draggable={!readOnly && editingIdx !== idx}
          onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; setDraggingIdx(idx); }}
          onDragEnd={handleDragEnd}
          onDragOver={(e) => handleDragOver(e, idx)}
          onDrop={handleDrop}
        >
          <span className="subtasks-field__drag-handle">
            <Icon name="drag_indicator" />
          </span>
          <button
            className={`subtasks-field__checkbox${task.done ? ' subtasks-field__checkbox--checked' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleToggle(idx)}
            disabled={readOnly}
          >
            <Icon name="check" />
          </button>
          {editingIdx === idx ? (
            <input
              ref={editInputRef}
              className="subtasks-field__edit-input"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); commitEdit(idx, editValue); }
                if (e.key === 'Escape') setEditingIdx(null);
              }}
              onBlur={() => commitEdit(idx, editValue)}
            />
          ) : (
            <span
              className={`subtasks-field__name${task.done ? ' subtasks-field__name--done' : ''}`}
              onClick={readOnly ? undefined : () => startEdit(idx)}
            >
              {task.text}
            </span>
          )}
          {!readOnly && (
            <button className="subtasks-field__delete" onMouseDown={(e) => e.preventDefault()} onClick={() => handleDelete(idx)}>
              <Icon name="close" />
            </button>
          )}
        </div>
      ))}

      {!readOnly && (
        <div
          className={`subtasks-field__add-row${dropIndicatorIdx === subtasks.length ? ' subtasks-field__add-row--drop-before' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDropIndicatorIdx(subtasks.length); }}
          onDrop={handleDrop}
        >
          <span className="subtasks-field__drag-handle-placeholder" aria-hidden="true" />
          <span className="subtasks-field__checkbox subtasks-field__checkbox--placeholder" aria-hidden="true" />
          <input
            ref={newInputRef}
            className="subtasks-field__input"
            type="text"
            placeholder="Ajouter une sous-tâche..."
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); handleAdd(); }
              if (e.key === 'Escape') setNewText('');
            }}
            onBlur={handleAdd}
          />
        </div>
      )}
    </div>
  );
}
