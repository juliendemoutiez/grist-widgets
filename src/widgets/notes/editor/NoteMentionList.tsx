import './NoteMentionList.scss';
import React, { useEffect, useState } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import { Icon } from '@lib';
import { DEFAULT_ICON, ICON_COL, TITLE_COL } from '../constants';

export interface MentionListHandle {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

export interface MentionState {
  items: RowRecord[];
  command: (attrs: { id: string; label: string; emoji?: string }) => void;
  clientRect?: (() => DOMRect | null) | null;
}

export const NoteMentionList = React.forwardRef<MentionListHandle, MentionState>(
  ({ items, command, clientRect }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);

    React.useImperativeHandle(ref, () => ({
      onKeyDown(event) {
        if (event.key === 'ArrowUp') {
          setSelectedIndex((i) => (i - 1 + Math.max(items.length, 1)) % Math.max(items.length, 1));
          return true;
        }
        if (event.key === 'ArrowDown') {
          setSelectedIndex((i) => (i + 1) % Math.max(items.length, 1));
          return true;
        }
        if (event.key === 'Enter') {
          const item = items[selectedIndex];
          if (item) command({ id: String(item.id), label: String(item[TITLE_COL] ?? ''), emoji: String(item[ICON_COL] ?? DEFAULT_ICON) });
          return true;
        }
        return false;
      },
    }), [items, command, selectedIndex]);

    useEffect(() => setSelectedIndex(0), [items]);

    const rect = clientRect?.();
    if (!rect || items.length === 0) return null;

    return (
      <div
        className="notes-mention-list"
        style={{ position: 'fixed', top: rect.bottom + 4, left: rect.left }}
      >
        {items.map((item, index) => (
          <button
            key={item.id}
            className={`notes-mention-list__item${index === selectedIndex ? ' notes-mention-list__item--selected' : ''}`}
            onMouseDown={(e) => {
              e.preventDefault();
              command({ id: String(item.id), label: String(item[TITLE_COL] ?? ''), emoji: String(item[ICON_COL] ?? DEFAULT_ICON) });
            }}
            onMouseEnter={() => setSelectedIndex(index)}
          >
            <Icon name="description" />
            <span>{String(item[TITLE_COL] ?? '') || 'Sans titre'}</span>
          </button>
        ))}
      </div>
    );
  }
);
NoteMentionList.displayName = 'NoteMentionList';
