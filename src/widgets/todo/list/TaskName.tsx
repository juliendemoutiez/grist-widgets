import { useLayoutEffect, useRef, useState } from 'react';
import { NAME_PLACEHOLDER } from '../constants';

function caretRangeAt(x: number, y: number): Range | null {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  };
  if (doc.caretRangeFromPoint) return doc.caretRangeFromPoint(x, y);
  const pos = doc.caretPositionFromPoint?.(x, y);
  if (!pos) return null;
  const range = document.createRange();
  range.setStart(pos.offsetNode, pos.offset);
  range.collapse(true);
  return range;
}

function caretRangeAtEnd(el: HTMLElement): Range {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  return range;
}

interface TaskNameProps {
  name: string;
  isDone: boolean;
  isEditing: boolean;
  onEditingChange: (editing: boolean) => void;
  /** Called with the trimmed name, only when it changed. */
  onRename: (name: string) => void;
}

/** Name of a task, edited in place with the caret where the user clicked. */
export function TaskName({ name, isDone, isEditing, onEditingChange, onRename }: TaskNameProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [clickPos, setClickPos] = useState<{ x: number; y: number } | null>(null);

  // React renders no text while editing: the browser owns it, so a refresh cannot replace it.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !isEditing) return;
    el.textContent = name;
    el.focus();
    const range = (clickPos && caretRangeAt(clickPos.x, clickPos.y)) ?? caretRangeAtEnd(el);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [isEditing]); // eslint-disable-line react-hooks/exhaustive-deps -- a name change mid-edit must not move the caret

  const commit = () => {
    onEditingChange(false);
    const next = ref.current?.textContent?.trim() ?? '';
    if (next !== name.trim()) onRename(next);
  };

  return (
    <span
      ref={ref}
      contentEditable={isEditing || undefined}
      suppressContentEditableWarning
      data-placeholder={NAME_PLACEHOLDER}
      className={[
        'todo-widget__name',
        isDone ? 'todo-widget__name--done' : '',
        isEditing ? 'todo-widget__name--editing' : '',
      ].filter(Boolean).join(' ')}
      onClick={isEditing ? undefined : (e) => {
        setClickPos({ x: e.clientX, y: e.clientY });
        onEditingChange(true);
      }}
      onBlur={isEditing ? commit : undefined}
      onKeyDown={isEditing ? (e) => {
        if (e.key === 'Enter') { e.preventDefault(); ref.current?.blur(); }
        if (e.key === 'Escape') { e.stopPropagation(); onEditingChange(false); }
      } : undefined}
    >
      {isEditing ? null : name}
    </span>
  );
}
