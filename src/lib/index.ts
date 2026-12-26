// Grist bindings
export { GristProvider, useGrist } from './contexts/GristContext';
export type { AttachmentMeta } from './contexts/GristContext';
export { NavigationProvider, useNavigation } from './contexts/NavigationContext';
export {
  parseRefTarget, parseRefListTarget, decodeRefList, decodeChoiceList,
  gristTsToDate, formatDateTime, formatDate, formatCellValue, isBeforeToday, toDateTimeLocal, fromDateTimeLocal,
  parseHyperlink, getHyperlinkDisplay, applyTransform,
} from './utils/grist';

// Hooks
export { useColumnMeta } from './hooks/useColumnMeta';
export type { ColumnMeta } from './hooks/useColumnMeta';
export { useReadOnlyFields } from './hooks/useReadOnlyFields';
export { useRelativeDate } from './hooks/useRelativeDate';

// Form components
export { PickerSelect } from './components/PickerSelect/PickerSelect';
export type { PickerOption } from './components/PickerSelect/PickerSelect';
export { DatePickerSelect } from './components/DatePickerSelect/DatePickerSelect';
export { MarkdownEditor } from './components/MarkdownEditor/MarkdownEditor';
export { EditorBubbleMenu } from './components/EditorBubbleMenu/EditorBubbleMenu';
export type { BubbleMenuItem } from './components/EditorBubbleMenu/EditorBubbleMenu';
export { WidgetSettings } from './components/WidgetSettings/WidgetSettings';

// UI primitives (Radix + local)
export { Icon } from './ui/Icon';
export type { IconProps } from './ui/Icon';
export { resolveIcon } from './ui/icon-registry';
export { Menu, MenuItem } from './ui/Menu';
export { Tooltip, TooltipProvider } from './ui/Tooltip';
export { Avatar } from './ui/Avatar';
export { ErrorBoundary } from './ui/ErrorBoundary';
export { Button } from './ui/Button';

// Shared types
export type {
  ScreenName, ScreenEntry, FieldDef, FormConfig, TimelineConfig, ListConfig, JsonFormConfig,
  TimelineSectionConfig, ListSectionConfig, TasksSectionConfig, CommentSectionConfig, SectionConfig,
  JsonScreenConfig, NestedFormWidgetConfig,
} from './types';
