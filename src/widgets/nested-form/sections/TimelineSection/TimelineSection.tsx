import './TimelineSection.scss';
import { useMemo, useState } from 'react';
import { decodeChoiceList, gristTsToDate, Icon, Menu, MenuItem, useGrist, useNavigation } from '@lib';
import type { TimelineConfig } from '../../config/types';
import type { SubFormProps } from '../../FormScreen/FormScreen';
import { asText } from '../relatedRows';
import { RelatedSection } from '../RelatedSection';
import { useRelatedRows } from '../useRelatedRows';

/** Strip markdown syntax and collapse to a single line. */
function stripMarkdown(text: string): string {
  return text
    .split('\n')
    .map((l) => l.replace(/\*\*|__|`/g, '').replace(/^[#>\-*+]+\s*/, '').trim())
    .filter((l) => l.length > 0)
    .join(' · ');
}

/** Today as a Grist Date cell: midnight UTC of the local calendar day. */
function today(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 1000;
}

function formatItemDate(value: unknown, isDateTime: boolean): string {
  if (typeof value !== 'number') return asText(value);
  return gristTsToDate(value)?.toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'short', year: 'numeric',
    // A Date cell is midnight UTC: another timezone could show the day before
    timeZone: isDateTime ? undefined : 'UTC',
  }) ?? '';
}

export function TimelineSection({ config, recordId }: { config: TimelineConfig; recordId: number }) {
  const { updateRecord } = useGrist();
  const { push } = useNavigation();
  const { rows, failed, columnMeta, linkFields, reload } = useRelatedRows(config, recordId);
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null);

  const { dateCol, typeCol, detailCol, deletedCol, addScreen } = config;
  const isDateTime = columnMeta?.[dateCol]?.type.startsWith('DateTime') ?? false;

  const items = useMemo(() => {
    const timestamp = (value: unknown) => (typeof value === 'number' ? value : 0);
    return rows
      ?.filter((row) => !(deletedCol && row[deletedCol]))
      .sort((a, b) => timestamp(b[dateCol]) - timestamp(a[dateCol]) || b.id - a.id)
      .map((row) => {
        const type = typeCol ? row[typeCol] : undefined;
        return {
          id: row.id,
          date: formatItemDate(row[dateCol], isDateTime),
          types: (Array.isArray(type) ? decodeChoiceList(type) : [asText(type)]).filter(Boolean),
          detail: detailCol ? asText(row[detailCol]) : '',
        };
      });
  }, [rows, dateCol, typeCol, detailCol, deletedCol, isDateTime]);

  const open = (screen: string, props: SubFormProps) => push(screen, { ...props });

  const handleAdd = (screen: string) => open(screen, {
    initialFields: { ...linkFields, ...(config.addDateCol && { [config.addDateCol]: today() }) },
  });

  const handleDelete = async (id: number) => {
    if (!deletedCol) return;
    try {
      await updateRecord(config.table, id, { [deletedCol]: true });
      reload();
    } catch { /* reported by GristProvider */ }
  };

  return (
    <RelatedSection
      icon={config.icon}
      title={config.title}
      count={items?.length ?? null}
      failed={failed}
      emptyMessage={config.emptyMessage}
      onAdd={addScreen && !config.readOnly ? () => handleAdd(addScreen) : undefined}
    >
      <div className="timeline">
        {items?.map((item, index) => (
          <div
            key={item.id}
            className={`timeline__item${menuOpenId === item.id ? ' timeline__item--menu-open' : ''}`}
            onClick={() => open(config.editScreen, { editId: String(item.id), editLabel: item.types.join(', ') })}
          >
            <div className="timeline__marker">
              <span className="timeline__dot" />
              {index < items.length - 1 && <span className="timeline__line" />}
            </div>
            <div className="timeline__content">
              <div className="timeline__header">
                <span className="timeline__date">{item.date || 'Non datée'}</span>
                <div className="timeline__header-right">
                  {item.types.length > 0 && (
                    <div className="timeline__types">
                      {item.types.map((t) => (
                        <span key={t} className="timeline__type">{t}</span>
                      ))}
                    </div>
                  )}
                  {deletedCol && (
                    <div className="timeline__menu-wrap">
                      <Menu
                        open={menuOpenId === item.id}
                        onOpenChange={(open) => setMenuOpenId(open ? item.id : null)}
                        align="end"
                        trigger={
                          <button
                            type="button"
                            className="timeline__action-btn"
                            onClick={(e) => e.stopPropagation()}
                            aria-label="Plus d'options"
                          >
                            <Icon name="more_horiz" />
                          </button>
                        }
                      >
                        <MenuItem icon="delete" danger onSelect={() => void handleDelete(item.id)}>
                          Supprimer
                        </MenuItem>
                      </Menu>
                    </div>
                  )}
                </div>
              </div>
              {index === 0 && item.detail && (
                <div className="timeline__detail">
                  <Icon name="arrow_forward" />
                  <span>{stripMarkdown(item.detail)}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </RelatedSection>
  );
}
