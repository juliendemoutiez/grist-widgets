import './ListSection.scss';
import { useMemo } from 'react';
import { Avatar, Icon, useNavigation } from '@lib';
import type { ListConfig } from '../../config/types';
import type { SubFormProps } from '../../FormScreen/FormScreen';
import { asText } from '../relatedRows';
import { RelatedSection } from '../RelatedSection';
import { useRelatedRows } from '../useRelatedRows';

const asHref = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export function ListSection({ config, recordId }: { config: ListConfig; recordId: number }) {
  const { push } = useNavigation();
  const { rows, failed, columnMeta, linkFields } = useRelatedRows(config, recordId);

  const items = useMemo(() => {
    const text = (row: Record<string, unknown>, colId?: string) => (colId ? asText(row[colId]) : '');
    return rows
      ?.map((row) => ({
        id: row.id,
        title: text(row, config.titleCol),
        subtitle: text(row, config.subtitleCol),
        badge: text(row, config.badgeCol),
        mail: text(row, config.mailCol),
        url: text(row, config.urlCol),
      }))
      .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  }, [rows, config]);

  const open = (screen: string, props: SubFormProps) => push(screen, { ...props });
  const { addScreen } = config;
  const badgeOptions = config.badgeCol ? columnMeta?.[config.badgeCol]?.widgetOptions?.choiceOptions : undefined;

  return (
    <RelatedSection
      icon={config.icon}
      title={config.title}
      count={items?.length ?? null}
      showCount
      failed={failed}
      emptyMessage={config.emptyMessage}
      onAdd={addScreen ? () => open(addScreen, { initialFields: linkFields }) : undefined}
    >
      <div className="list-section__items">
        {items?.map((item) => {
          const colors = badgeOptions?.[item.badge];
          return (
            <div
              key={item.id}
              className="list-item"
              onClick={() => open(config.editScreen, { editId: String(item.id), editLabel: item.title })}
            >
              <Avatar fullName={item.title || '?'} size="small" />
              <div className="list-item__text">
                <span className="list-item__title">{item.title || 'Sans nom'}</span>
                {item.subtitle && <span className="list-item__subtitle">{item.subtitle}</span>}
              </div>
              {item.badge && (
                <span
                  className="list-item__badge"
                  style={colors?.fillColor ? { backgroundColor: colors.fillColor, color: colors.textColor } : undefined}
                >
                  {item.badge}
                </span>
              )}
              {item.mail && (
                <a
                  href={`mailto:${item.mail}`}
                  className="list-item__action"
                  title={item.mail}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Icon name="mail" />
                </a>
              )}
              {item.url && (
                <a
                  href={asHref(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="list-item__action"
                  title={item.url}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Icon name="link" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </RelatedSection>
  );
}
