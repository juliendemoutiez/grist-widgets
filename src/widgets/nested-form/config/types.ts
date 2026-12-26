import type { ScreenName } from '@lib';

/** Declarative definition of a single form field. */
export interface FieldDef {
  colId: string;
  icon: string;
  label: string;
  addLabel?: string;
  readOnly?: boolean;
  required?: boolean;
  avatar?: boolean;
  /** Text transform applied on blur: 'uppercase' or 'capitalize' (first letter of each word). */
  transform?: 'uppercase' | 'capitalize';
  /** Screen to push when the "add" button is clicked on a Ref field */
  refAddScreen?: ScreenName;
  /** Screen to push when a selected Ref chip is clicked */
  refEditScreen?: ScreenName;
  /** Column to use as display label for Ref/RefList options (defaults to 'Nom') */
  refLabelCol?: string;
  /** Show a mailto: link icon next to the field value */
  mailto?: boolean;
  /** Allow creating new choices directly from the picker (Choice and ChoiceList columns) */
  createChoice?: boolean;
}

/** Declarative configuration for a generic timeline section. */
export interface TimelineConfig {
  /** Grist table to fetch items from, e.g. 'INTERACTIONS' */
  table: string;
  /** Column in that table referencing the parent record */
  filterCol: string;
  /** Whether filterCol is a plain Ref or a RefList */
  refType: 'Ref' | 'RefList';
  /** Column holding the item date (Grist Unix timestamp) */
  dateCol: string;
  /** Column holding the item type/title label, shown as chips. No chips when omitted. */
  typeCol?: string;
  /** Optional column shown as a detail line with an arrow icon */
  detailCol?: string;
  /** Screen pushed when the add button is clicked. Not needed when readOnly. */
  addScreen?: ScreenName;
  /** If set, pre-fill this column with today's UTC date on add */
  addDateCol?: string;
  /** Screen pushed when an item is clicked */
  editScreen: ScreenName;
  /** Boolean column used for soft-deletion. When set, items are excluded once true and a delete action is shown. */
  deletedCol?: string;
  /** Hide the add button — for items the form must not create, e.g. rows of a summary table. */
  readOnly?: boolean;
  /** Section heading */
  title: string;
  /** Material icon name for the section heading */
  icon: string;
  /** Message shown when the list is empty */
  emptyMessage?: string;
}

/** Declarative configuration for a list of related rows, e.g. an organisation's contacts. */
export interface ListConfig {
  /** Grist table to fetch items from, e.g. 'Contacts' */
  table: string;
  /** Column in that table referencing the parent record */
  filterCol: string;
  /** Whether filterCol is a plain Ref or a RefList */
  refType: 'Ref' | 'RefList';
  /** Column holding the item name, also used for its avatar */
  titleCol: string;
  /** Optional column shown under the name */
  subtitleCol?: string;
  /** Optional Choice column shown as a chip, coloured as in Grist */
  badgeCol?: string;
  /** Optional column holding an e-mail address, shown as a mailto: link */
  mailCol?: string;
  /** Optional column holding a URL, shown as an external link */
  urlCol?: string;
  /** Screen pushed when an item is clicked */
  editScreen: ScreenName;
  /** Screen pushed by the add button, with filterCol pre-set to the parent. No button when omitted. */
  addScreen?: ScreenName;
  /** Section heading */
  title: string;
  /** Material icon name for the section heading */
  icon: string;
  /** Message shown when the list is empty */
  emptyMessage?: string;
}

export interface TimelineSectionConfig extends TimelineConfig {
  type: 'timeline';
}

export interface TasksSectionConfig {
  type: 'tasks';
  /** Same table as the screen's, when given. */
  table?: string;
  /** Column of the form's record containing the JSON-encoded subtask list. */
  col: string;
  /** Section heading. */
  title?: string;
  /** Material icon name. */
  icon?: string;
}

export interface CommentSectionConfig {
  type: 'comment';
  /** Column on the current record to read/write. */
  col: string;
  /** Section heading. */
  title: string;
  /** Material icon name. */
  icon: string;
}

export interface ListSectionConfig extends ListConfig {
  type: 'list';
}

export type SectionConfig = TimelineSectionConfig | ListSectionConfig | TasksSectionConfig | CommentSectionConfig;

export interface ScreenConfig {
  /** Form of the record selected in Grist, or of a related record opened from another screen. */
  mode: 'currentRecord' | 'subForm';
  /** Grist table name, e.g. 'PROJETS' */
  table: string;
  fields: FieldDef[];
  /** Column used for the editable title, e.g. 'Nom'. Optional only when titleText is set. */
  titleColId?: string;
  titleDefault: string;
  titlePlaceholder: string;
  /** When true, the title is displayed but not editable (e.g. for computed columns). */
  titleReadOnly?: boolean;
  /** Fixed header title, e.g. "Accompagnements": read-only, never written to a column. */
  titleText?: string;
  /** Prepended to the formatted titleColId date value, e.g. "Interaction du ". */
  titlePrefix?: string;
  /** Column whose Grist timestamp is shown as a relative date in the header */
  headerDateColId?: string;
  /** Prefix for the relative date, e.g. 'Créé' */
  headerDatePrefix?: string;
  /**
   * Column whose truthy value triggers a banner at the top of the form, showing that value as text.
   * Prefix the value with a type and "::" to control severity, e.g. "error:: Ce champ est invalide".
   * Recognized types: 'warning' (default), 'error', 'info'.
   */
  alertColId?: string;
  /** Label for the "new record" button shown in currentRecord mode. If omitted, no button is shown. */
  newRecordLabel?: string;
  /** Message shown when no record is selected. */
  emptyMessage?: string;
  sections?: SectionConfig[];
}

export interface NestedFormWidgetConfig {
  initialScreen: string;
  screens: Record<string, ScreenConfig>;
}
