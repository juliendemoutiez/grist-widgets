import './FormScreen.scss';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { gristTsToDate, Icon, useColumnMeta, useGrist, useNavigation, useReadOnlyFields, useRelativeDate } from '@lib';
import type { FieldDef, FormConfig } from '@lib';
import { FormShell } from '../FormShell/FormShell';
import { FormField } from '../fields/FormField';
import { useCreateChoice } from '../fields/useCreateChoice';
import { formTitle } from '../record/formTitle';
import { useRecord } from '../record/useRecord';
import type { Values } from '../record/recordStore';

/** Props given to a sub-form when it is pushed on the navigation stack. */
export interface SubFormProps {
  /** Record to edit. When absent, one is created once the user has entered something. */
  editId?: string;
  /** Title shown while the record loads. */
  editLabel?: string;
  /** Values set on a new record. */
  initialFields?: Values;
  /** Called with the id of a new record, to link it to the form it was added from. */
  onCreated?: (id: number) => void;
}

/** The form's record, for the sections shown under its fields. */
export interface FormRecord {
  /** null while a new record has not been created yet. */
  id: number | null;
  /** Changes when the form shows another record. */
  resetKey: string | number;
  values: Values;
  isReadOnly: (colId: string) => boolean;
  edit: (colId: string, value: unknown) => void;
  save: (colId: string) => void;
}

interface FormScreenProps {
  config: FormConfig;
  mode: 'currentRecord' | 'subForm';
  /** Whether this screen is the one on top of the navigation stack. */
  isActive: boolean;
  subForm?: SubFormProps;
  /** Render prop for the sections. */
  children?: (record: FormRecord) => ReactNode;
}

function RelativeDate({ date, prefix }: { date: Date; prefix: string }) {
  return <>{useRelativeDate(date, prefix)}</>;
}

const ALERT_TYPES = ['warning', 'error', 'info'] as const;
type AlertType = typeof ALERT_TYPES[number];

/**
 * Alert column values may prefix their message with a type, e.g. "error:: Un projet existe déjà...".
 * Falls back to "warning" when no recognized prefix is present, so plain-text alerts keep working.
 */
function parseAlert(raw: string): { type: AlertType; message: string } {
  const idx = raw.indexOf('::');
  if (idx !== -1) {
    const prefix = raw.slice(0, idx).trim().toLowerCase();
    if ((ALERT_TYPES as readonly string[]).includes(prefix)) {
      return { type: prefix as AlertType, message: raw.slice(idx + 2).trim() };
    }
  }
  return { type: 'warning', message: raw };
}

export function FormScreen({ config, mode, isActive, subForm = {}, children }: FormScreenProps) {
  const { record: selected, createRecord, setCursorPos } = useGrist();
  const { push, pop, resetToRoot } = useNavigation();
  const loadedMeta = useColumnMeta(config.table);
  const { columnMeta, createChoice } = useCreateChoice(config.table, loadedMeta);
  const readOnlyFields = useReadOnlyFields(config.table);
  const titleReadOnly = config.titleReadOnly || readOnlyFields.has(config.titleColId);

  // ── Record ─────────────────────────────────────────────────────────────────

  const isLinked = mode === 'currentRecord';
  const selectedId = selected?.id ?? null;
  const { store, state } = useRecord({
    table: config.table,
    isLinked,
    recordKey: isLinked ? selectedId : (subForm.editId ? Number(subForm.editId) : 'new'),
    initialFields: subForm.initialFields,
    defaults: titleReadOnly ? {} : { [config.titleColId]: config.titleDefault },
    onCreated: subForm.onCreated,
  });
  const { key, values } = state;

  // Selecting another row closes the sub-forms opened from the previous one
  useEffect(() => { if (isLinked) resetToRoot(); }, [isLinked, selectedId, resetToRoot]);

  // Back from a sub-form: what it changed may show here, in a relation or a formula
  const [refReloadKey, setRefReloadKey] = useState(0);
  const wasActive = useRef(isActive);
  useEffect(() => {
    if (isActive && !wasActive.current) {
      setRefReloadKey((k) => k + 1);
      void store.refresh();
    }
    wasActive.current = isActive;
  }, [isActive, store]);

  // ── Title ──────────────────────────────────────────────────────────────────

  const title = formTitle(config, values, columnMeta[config.titleColId]?.type)
    || (key === null ? subForm.editLabel ?? '' : titleReadOnly ? config.titleDefault : '');

  const handleTitleBlur = () => {
    if (key === null || !store.isEdited(key, config.titleColId)) return;
    const text = title.trim();
    if (!text && key === 'new') {
      store.discard(key, config.titleColId); // still nothing worth creating a record for
      return;
    }
    if (text !== title || !text) store.edit(key, config.titleColId, text || config.titleDefault);
    void store.save(key, config.titleColId);
  };

  const createdAt = useMemo(
    () => (config.headerDateColId ? gristTsToDate(values[config.headerDateColId]) : null),
    [config.headerDateColId, values],
  );

  // ── Navigation ─────────────────────────────────────────────────────────────

  const leaveAnyway = useRef(false);
  const handleBack = async () => {
    // Stay when something could not be saved, but do not trap the user: the next click leaves
    if (key !== null && !leaveAnyway.current && !await store.saveAll(key)) {
      leaveAnyway.current = true;
      return;
    }
    pop();
  };

  const handleRefAdd = ({ colId, refAddScreen }: FieldDef) => {
    if (key === null || !refAddScreen) return;
    const isList = (columnMeta[colId]?.type ?? '').startsWith('RefList:');
    const props: SubFormProps = {
      onCreated: (id) => void store.addReference(key, colId, id, isList),
    };
    push(refAddScreen, { ...props });
  };

  const handleRefOpen = ({ refEditScreen }: FieldDef, id: string, label: string) => {
    if (!refEditScreen) return;
    const props: SubFormProps = { editId: id, editLabel: label };
    push(refEditScreen, { ...props });
  };

  const handleNewRecord = async () => {
    try {
      const id = await createRecord(config.table, titleReadOnly ? {} : { [config.titleColId]: config.titleDefault });
      await new Promise((r) => setTimeout(r, 300)); // Grist needs the row in its view to select it
      await setCursorPos(id);
    } catch { /* reported by GristProvider */ }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  const alertValue = config.alertColId ? values[config.alertColId] : null;
  const alert = alertValue ? parseAlert(String(alertValue)) : null;

  const newRecordButton = isLinked && config.newRecordLabel && (
    <button type="button" className="new-record-btn" onClick={() => void handleNewRecord()}>
      <Icon name="add" />
      {config.newRecordLabel}
    </button>
  );

  if (isLinked && selectedId === null) {
    return (
      <>
        {newRecordButton}
        <div className="empty-state">
          <Icon name="description" className="empty-state__icon" />
          <p className="empty-state__text">{config.emptyMessage ?? 'Sélectionnez un enregistrement'}</p>
        </div>
      </>
    );
  }

  return (
    <>
      {newRecordButton}
      <FormShell
        title={title}
        onTitleChange={titleReadOnly || key === null || state.loadFailed ? undefined : (v) => store.edit(key, config.titleColId, v)}
        onTitleBlur={handleTitleBlur}
        titleDefault={config.titleDefault}
        titlePlaceholder={config.titlePlaceholder}
        headerRight={createdAt && <RelativeDate date={createdAt} prefix={config.headerDatePrefix ?? ''} />}
        onBack={() => void handleBack()}
      >
        {state.loadFailed && <p className="empty-state__text">Impossible de charger cet enregistrement.</p>}
        {alert && (
          <div className={`form-alert-banner form-alert-banner--${alert.type}`}>
            <span>{alert.message}</span>
          </div>
        )}
        {/* Not before the column types are known, nor before the record is loaded: adding to a list that looks empty would replace it */}
        {key !== null && !state.loadFailed && loadedMeta && (
          <>
            <div className="meta-section">
              {config.fields.map((f) => (
                <FormField
                  key={f.colId}
                  field={f}
                  value={values[f.colId]}
                  onChange={(v) => store.edit(key, f.colId, v)}
                  onSave={() => void store.save(key, f.colId)}
                  columnMeta={columnMeta[f.colId]}
                  readOnly={f.readOnly || readOnlyFields.has(f.colId)}
                  onCreateChoice={(label) => createChoice(f.colId, label)}
                  onAddRef={() => handleRefAdd(f)}
                  onOpenRef={(id, label) => handleRefOpen(f, id, label)}
                  refReloadKey={refReloadKey}
                />
              ))}
            </div>
            {children?.({
              id: key === 'new' ? null : key,
              // A new record keeps its identity once created, or the text being typed would be reset
              resetKey: isLinked ? key : 'sub-form',
              values,
              isReadOnly: (colId) => readOnlyFields.has(colId),
              edit: (colId, value) => store.edit(key, colId, value),
              save: (colId) => void store.save(key, colId),
            })}
          </>
        )}
      </FormShell>
    </>
  );
}
