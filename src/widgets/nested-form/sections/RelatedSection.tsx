import './RelatedSection.scss';
import type { ReactNode } from 'react';
import { Icon } from '@lib';

interface RelatedSectionProps {
  icon: string;
  title: string;
  /** Number of rows, null while they load. */
  count: number | null;
  showCount?: boolean;
  failed: boolean;
  emptyMessage?: string;
  /** No add button when omitted. */
  onAdd?: () => void;
  children: ReactNode;
}

/** Frame of a section listing related rows: heading, add button, and message when there are none. */
export function RelatedSection({ icon, title, count, showCount, failed, emptyMessage = 'Aucun élément', onAdd, children }: RelatedSectionProps) {
  return (
    <div>
      <hr className="section-divider" />
      <div className="section-title">
        <Icon name={icon} />
        {title}
        {showCount && !!count && <span className="section-title__count">{count}</span>}
        {onAdd && (
          <button type="button" className="section-title__add" onClick={onAdd} aria-label="Ajouter">
            <Icon name="add" />
          </button>
        )}
      </div>
      {count === 0 && (
        <div className="section-empty">{failed ? 'Impossible de charger les données' : emptyMessage}</div>
      )}
      {!!count && children}
    </div>
  );
}
