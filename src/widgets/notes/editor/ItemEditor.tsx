import './ItemEditor.scss';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Mention from '@tiptap/extension-mention';
import { Markdown } from 'tiptap-markdown';
import type { RowRecord } from 'grist-plugin-api';
import { EditorBubbleMenu, Icon } from '@lib';
import type { BubbleMenuItem } from '@lib';
import { CONTENT_COL, ICON_COL, PARENT_COL, S_DELETED, STATUS_COL, TITLE_COL } from '../constants';
import { EmojiPicker } from './EmojiPicker';
import { NoteMentionList } from './NoteMentionList';
import type { MentionListHandle, MentionState } from './NoteMentionList';
import { parseContent, useContentSync } from './useContentSync';

const MENU_ITEMS: readonly BubbleMenuItem[] = [
  'bold', 'italic', 'strike', 'divider', 'h1', 'h2', 'divider', 'bulletList', 'orderedList', 'blockquote', 'code',
];

/** Editor of one note. Mount it with the note id as `key`: its state belongs to that note. */
export function ItemEditor({ item, allRecords, onSaveTitle, onSaveContent, onSaveIcon, onNavigate, onOpenSidebar, focusEndKey, isArchived, isDeleted }: {
  item: RowRecord;
  allRecords: RowRecord[];
  /** The onSave* callbacks resolve to whether the save succeeded. */
  onSaveTitle: (t: string) => Promise<boolean>;
  onSaveContent: (c: string) => Promise<boolean>;
  onSaveIcon: (icon: string) => Promise<boolean>;
  onNavigate: (id: number) => void;
  onOpenSidebar: () => void;
  focusEndKey?: number;
  isArchived?: boolean;
  isDeleted?: boolean;
}) {
  const remoteTitle = String(item[TITLE_COL] ?? '');
  const remoteIcon  = String(item[ICON_COL] ?? '');
  const [titleDraft, setTitleDraft] = useState(remoteTitle);
  const [iconDraft, setIconDraft]   = useState(remoteIcon);

  // Follow changes made elsewhere, unless the title has unsaved edits here.
  const lastRemoteTitle = useRef(remoteTitle);
  useEffect(() => {
    const previous = lastRemoteTitle.current;
    lastRemoteTitle.current = remoteTitle;
    setTitleDraft((draft) => (draft === previous ? remoteTitle : draft));
  }, [remoteTitle]);
  useEffect(() => { setIconDraft(remoteIcon); }, [remoteIcon]);

  const breadcrumbs = useMemo(() => {
    const trail: RowRecord[] = [];
    let current = item;
    for (let i = 0; i < 20; i++) {
      const parentId = Number(current[PARENT_COL]);
      if (!parentId) break;
      const parent = allRecords.find((r) => r.id === parentId);
      if (!parent) break;
      trail.unshift(parent);
      current = parent;
    }
    return trail;
  }, [item, allRecords]);

  const titleRef       = useRef<HTMLInputElement>(null);
  const mentionListRef = useRef<MentionListHandle>(null);
  const [mentionState, setMentionState] = useState<MentionState | null>(null);

  const allRecordsRef = useRef(allRecords);
  useEffect(() => { allRecordsRef.current = allRecords; }, [allRecords]);

  const [focusTitleOnMount] = useState(!remoteTitle && !isDeleted);
  useEffect(() => { if (focusTitleOnMount) titleRef.current?.focus(); }, [focusTitleOnMount]);

  const remoteContent = String(item[CONTENT_COL] ?? '');
  const { attach, handleUpdate, flush } = useContentSync(remoteContent, onSaveContent);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Commencez à écrire…' }),
      Markdown.configure({ html: false, transformPastedText: true, transformCopiedText: true }),
      Mention.configure({
        HTMLAttributes: { class: 'notes-mention' },
        renderHTML({ options, node }: { options: { HTMLAttributes: Record<string, unknown> }; node: { attrs: Record<string, unknown> } }) {
          const noteId = Number(node.attrs.id);
          const record = allRecordsRef.current.find(r => r.id === noteId);
          const emoji = record ? String(record[ICON_COL] ?? '') : '';
          const children: unknown[] = [];
          if (emoji) children.push(['span', { class: 'notes-mention__emoji' }, emoji]);
          children.push(['span', { class: 'notes-mention__label' }, String(node.attrs.label ?? '')]);
          return ['span', { ...options.HTMLAttributes, 'data-note-id': String(node.attrs.id) }, ...children];
        },
        suggestion: {
          char: '[[',
          allowSpaces: true,
          items: ({ query }: { query: string }) =>
            allRecordsRef.current
              .filter((r) => r.id !== item.id && r[STATUS_COL] !== S_DELETED && String(r[TITLE_COL] ?? '').toLowerCase().includes(query.toLowerCase()))
              .slice(0, 8),
          render: () => ({
            onStart: (props: MentionState) => setMentionState(props),
            onUpdate: (props: MentionState) => setMentionState(props),
            onExit: () => setMentionState(null),
            onKeyDown: ({ event }: { event: KeyboardEvent }) => mentionListRef.current?.onKeyDown(event) ?? false,
          }),
        },
      }),
    ],
    content: parseContent(remoteContent),
    editable: !isDeleted,
    onUpdate: ({ editor: ed }) => handleUpdate(ed),
  });
  useEffect(() => { attach(editor); }, [attach, editor]);

  // A deleted note stays visible but is frozen — no typing, no autosave.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    // false: do not emit an update, which would save the note just for being opened
    editor.setEditable(!isDeleted, false);
  }, [editor, isDeleted]);

  // Focus to end when parent increments focusEndKey (e.g. opening today's daily note)
  useEffect(() => {
    if (!editor || editor.isDestroyed || !focusEndKey || isDeleted) return;
    editor.commands.focus('end');
  }, [focusEndKey, editor, isDeleted]);

  useEffect(() => {
    if (!editor) return;
    const save = () => void flush();
    editor.on('blur', save);
    return () => { editor.off('blur', save); };
  }, [editor, flush]);

  const handleTitleBlur = () => {
    // Saving an untouched title could undo a rename made elsewhere.
    if (isDeleted || titleDraft === remoteTitle) return;
    const title = titleDraft.trim() || 'Sans titre';
    setTitleDraft(title);
    void onSaveTitle(title);
  };

  const handleIconChange = async (emoji: string) => {
    setIconDraft(emoji);
    if (!await onSaveIcon(emoji)) setIconDraft(remoteIcon);
  };

  const handleEditorClick = (e: React.MouseEvent) => {
    const noteId = (e.target as HTMLElement).closest('[data-note-id]')?.getAttribute('data-note-id');
    if (noteId) {
      e.preventDefault();
      onNavigate(Number(noteId));
    }
  };

  return (
    <>
      {mentionState && createPortal(
        <NoteMentionList ref={mentionListRef} {...mentionState} />,
        document.body,
      )}
      <div className={`notes__editor${isDeleted ? ' notes__editor--locked' : ''}`}>
        <div className="notes__editor-inner">
          {isArchived && !isDeleted && (
            <div className="notes__status-badge">
              <Icon name="inventory_2" />
              <span>Page archivée</span>
            </div>
          )}
          {breadcrumbs.length > 0 && (
            <div className="notes__breadcrumb">
              {breadcrumbs.map((p, i) => (
                <React.Fragment key={p.id}>
                  <button className="notes__breadcrumb-item" onClick={() => onNavigate(p.id)}>
                    {p[ICON_COL] ? <span className="notes__breadcrumb-emoji">{String(p[ICON_COL])}</span> : null}
                    <span>{String(p[TITLE_COL] ?? '') || 'Sans titre'}</span>
                  </button>
                  {i < breadcrumbs.length - 1 && (
                    <Icon name="chevron_right" className="notes__breadcrumb-sep" />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
          <div className="notes__title-row">
            <button className="notes__nav-toggle" onClick={onOpenSidebar} aria-label="Menu">
              <Icon name="menu" />
            </button>
            <EmojiPicker
              value={iconDraft}
              onChange={(emoji) => void handleIconChange(emoji)}
              disabled={isDeleted}
            />
            <input
              ref={titleRef}
              className="notes__note-title"
              value={titleDraft}
              placeholder="Sans titre"
              readOnly={isDeleted}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={handleTitleBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); editor?.commands.focus('start'); }
              }}
            />
          </div>

          <div className="notes__tiptap-wrap" onClick={handleEditorClick}>
            {editor && !isDeleted && <EditorBubbleMenu editor={editor} items={MENU_ITEMS} />}
            <EditorContent editor={editor} />
          </div>
        </div>
        {isDeleted && (
          <div className="notes__deleted-overlay">
            <div className="notes__deleted-card">
              <Icon name="delete" className="notes__deleted-icon" />
              <p className="notes__deleted-title">Cette page est supprimée</p>
              <p className="notes__deleted-text">Elle est en lecture seule et ne peut plus être modifiée.</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
