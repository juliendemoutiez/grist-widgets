import { useState } from 'react';
import { getHyperlinkDisplay, Icon, parseHyperlink } from '@lib';
import type { FieldProps } from './types';
import { StaticValue } from './StaticValue';

/** Text column shown as a link in Grist: "https://url" or "Label https://url". */
export function HyperlinkField({ value, onChange, onSave, readOnly }: FieldProps) {
  const [editing, setEditing] = useState(false);
  const parsed = parseHyperlink(value);

  if (parsed && (readOnly || !editing)) {
    const link = (
      <a href={parsed.url} target="_blank" rel="noopener noreferrer" className="meta-row__hl-chip">
        {getHyperlinkDisplay(parsed)}
      </a>
    );
    if (readOnly) return link;
    return (
      <div className="meta-row__link-wrap">
        {link}
        <button type="button" className="meta-row__hl-edit" onClick={() => setEditing(true)} title="Modifier">
          <Icon name="edit" />
        </button>
      </div>
    );
  }
  if (readOnly) return <StaticValue />;

  return (
    <input
      type="text"
      className="meta-row__input"
      value={value != null ? String(value) : ''}
      autoFocus={editing}
      placeholder="Vide"
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onChange={(e) => { setEditing(true); onChange(e.target.value); }}
      onBlur={() => { setEditing(false); onSave(); }}
    />
  );
}
