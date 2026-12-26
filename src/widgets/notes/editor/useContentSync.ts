import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { createContentSync } from './contentSync';

/** Content is stored as tiptap JSON; plain text or Markdown written by other means is kept as is. */
export function parseContent(raw: string): string | object {
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : raw;
  } catch {
    return raw;
  }
}

/** Connects the note editor to createContentSync. `onSave` resolves to whether the save succeeded. */
export function useContentSync(remote: string, onSave: (content: string) => Promise<boolean>) {
  const editorRef = useRef<Editor | null>(null);
  const onSaveRef = useRef(onSave);
  useEffect(() => { onSaveRef.current = onSave; }, [onSave]);

  const [sync] = useState(() => createContentSync({
    initial: remote,
    save: (content) => onSaveRef.current(content),
    show: (content) => {
      const editor = editorRef.current;
      if (!editor || editor.isDestroyed) return;
      const { from, to } = editor.state.selection;
      editor.chain()
        .setMeta('addToHistory', false)
        .setContent(parseContent(content), { emitUpdate: false })
        .setTextSelection({ from, to })
        .run();
    },
  }));

  useEffect(() => { sync.receive(remote); }, [sync, remote]);

  // Leaving the note: save now rather than losing what the autosave delay still holds.
  useEffect(() => () => { void sync.flush(); }, [sync]);

  const handleUpdate = useCallback((editor: Editor) => sync.edit(JSON.stringify(editor.getJSON())), [sync]);
  const attach = useCallback((editor: Editor | null) => { editorRef.current = editor; }, []);

  return { attach, handleUpdate, flush: sync.flush };
}
