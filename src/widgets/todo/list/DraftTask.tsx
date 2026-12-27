import { useState } from 'react';
import { NAME_PLACEHOLDER } from '../constants';

interface DraftTaskProps {
  /** Create the task. The draft keeps its text when this rejects. */
  onCreate: (name: string) => Promise<unknown>;
  onClose: () => void;
}

/** Row where the name of a new task is typed. */
export function DraftTask({ onCreate, onClose }: DraftTaskProps) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const save = () => {
    if (saving) return;
    setSaving(true);
    onCreate(name.trim()).then(onClose, () => setSaving(false));
  };

  return (
    <li className="todo-widget__item" onClick={(e) => e.stopPropagation()}>
      <span className="todo-widget__checkbox todo-widget__checkbox--hidden" aria-hidden="true" />
      <input
        autoFocus
        type="text"
        className="todo-widget__draft-name"
        value={name}
        readOnly={saving}
        placeholder={NAME_PLACEHOLDER}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => { if (name.trim()) save(); else if (!saving) onClose(); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); save(); }
          if (e.key === 'Escape' && !saving) { e.preventDefault(); onClose(); }
        }}
      />
    </li>
  );
}
