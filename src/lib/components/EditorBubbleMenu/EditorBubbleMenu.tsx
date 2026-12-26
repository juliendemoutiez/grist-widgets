import './editor-bubble-menu.scss';
import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { Icon } from '../../ui/Icon';

interface Action {
  /** Icon name, or a short text label when there is no icon. */
  icon?: string;
  text?: string;
  title: string;
  isActive?: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

const ACTIONS = {
  bold:        { icon: 'format_bold',          title: 'Gras',            isActive: (e) => e.isActive('bold'),                  run: (e) => e.chain().focus().toggleBold().run() },
  italic:      { icon: 'format_italic',        title: 'Italique',        isActive: (e) => e.isActive('italic'),                run: (e) => e.chain().focus().toggleItalic().run() },
  strike:      { icon: 'format_strikethrough', title: 'Barré',           isActive: (e) => e.isActive('strike'),                run: (e) => e.chain().focus().toggleStrike().run() },
  h1:          { text: 'H1',                   title: 'Titre 1',         isActive: (e) => e.isActive('heading', { level: 1 }), run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
  h2:          { text: 'H2',                   title: 'Titre 2',         isActive: (e) => e.isActive('heading', { level: 2 }), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  bulletList:  { icon: 'format_list_bulleted', title: 'Liste à puces',   isActive: (e) => e.isActive('bulletList'),            run: (e) => e.chain().focus().toggleBulletList().run() },
  orderedList: { icon: 'format_list_numbered', title: 'Liste numérotée', isActive: (e) => e.isActive('orderedList'),           run: (e) => e.chain().focus().toggleOrderedList().run() },
  blockquote:  { icon: 'format_quote',         title: 'Citation',        isActive: (e) => e.isActive('blockquote'),            run: (e) => e.chain().focus().toggleBlockquote().run() },
  code:        { icon: 'code',                 title: 'Code',            isActive: (e) => e.isActive('code'),                  run: (e) => e.chain().focus().toggleCode().run() },
  rule:        { icon: 'horizontal_rule',      title: 'Séparateur',                                                            run: (e) => e.chain().focus().setHorizontalRule().run() },
} satisfies Record<string, Action>;

export type BubbleMenuItem = keyof typeof ACTIONS | 'divider';

export function EditorBubbleMenu({ editor, items }: { editor: Editor; items: readonly BubbleMenuItem[] }) {
  // tiptap v3 does not re-render on each transaction: subscribe, or active states go stale.
  const active = useEditorState({
    editor,
    selector: ({ editor: ed }) =>
      Object.fromEntries(Object.entries<Action>(ACTIONS).map(([key, a]) => [key, a.isActive?.(ed) ?? false])),
  });

  return (
    <BubbleMenu editor={editor} options={{ placement: 'top', offset: 8 }}>
      <div className="rte-bubble">
        {items.map((item, i) => {
          if (item === 'divider') return <div key={i} className="rte-bubble__divider" />;
          const action: Action = ACTIONS[item];
          return (
            <button
              key={item}
              type="button"
              className={`rte-toolbar__btn${active[item] ? ' rte-toolbar__btn--active' : ''}`}
              title={action.title}
              onMouseDown={(e) => {
                e.preventDefault(); // keep editor focus
                action.run(editor);
              }}
            >
              {action.icon ? <Icon name={action.icon} /> : <span className="rte-toolbar__text">{action.text}</span>}
            </button>
          );
        })}
      </div>
    </BubbleMenu>
  );
}
