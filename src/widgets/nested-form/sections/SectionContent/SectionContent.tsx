import '../sections.scss';
import { useMemo } from 'react';
import { MarkdownEditor } from '@lib';
import type { SectionConfig, TimelineSectionConfig, ListSectionConfig } from '@lib';
import type { FormRecord } from '../../FormScreen/FormScreen';
import { TimelineSection } from '../TimelineSection/TimelineSection';
import { ListSection } from '../ListSection/ListSection';
import { SubtasksSection } from '../SubtasksSection/SubtasksSection';

interface SectionContentProps {
  section: SectionConfig;
  record: FormRecord;
}

export function SectionContent({ section, record }: SectionContentProps) {
  const timelineConfig = useMemo(() => {
    if (section.type !== 'timeline') return null;
    const { type: _type, ...config } = section as TimelineSectionConfig;
    return config;
  }, [section]);

  const listConfig = useMemo(() => {
    if (section.type !== 'list') return null;
    const { type: _type, ...config } = section as ListSectionConfig;
    return config;
  }, [section]);

  // Rows can only point to a record that exists
  if (section.type === 'timeline' && timelineConfig) {
    return record.id === null ? null : <TimelineSection config={timelineConfig} filterId={record.id} />;
  }
  if (section.type === 'list' && listConfig) {
    return record.id === null ? null : <ListSection config={listConfig} filterId={record.id} />;
  }
  // Tasks and comments are columns of the form's own record
  if (section.type === 'tasks') {
    return (
      <SubtasksSection
        key={record.resetKey}
        value={record.values[section.col]}
        onChange={(value) => { record.edit(section.col, value); record.save(section.col); }}
        title={section.title}
        icon={section.icon}
        readOnly={record.isReadOnly(section.col)}
      />
    );
  }
  if (section.type === 'comment') {
    const value = record.values[section.col];
    return (
      <MarkdownEditor
        icon={section.icon}
        label={section.title}
        value={value != null ? String(value) : ''}
        onChange={(text) => record.edit(section.col, text)}
        onBlur={() => record.save(section.col)}
        resetToken={record.resetKey}
        readOnly={record.isReadOnly(section.col)}
      />
    );
  }
  return null;
}
