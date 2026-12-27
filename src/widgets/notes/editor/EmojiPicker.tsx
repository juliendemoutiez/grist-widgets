import './EmojiPicker.scss';
import { useEffect, useRef, useState } from 'react';
import { COMMON_EMOJIS, DEFAULT_ICON } from '../constants';

export function EmojiPicker({ value, onChange, disabled }: { value: string; onChange: (e: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="notes__emoji-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`notes__emoji-btn${open ? ' notes__emoji-btn--open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        title={disabled ? undefined : 'Choisir un emoji'}
      >
        {value || DEFAULT_ICON}
      </button>
      {open && (
        <div className="notes__emoji-picker">
          {COMMON_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={`notes__emoji-option${emoji === value ? ' notes__emoji-option--active' : ''}`}
              onClick={() => { onChange(emoji); setOpen(false); }}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
