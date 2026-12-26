export const AUTOSAVE_DELAY_MS = 1500;
/** Time left for Grist to send our own save back before trusting what it holds. */
export const ECHO_DELAY_MS = 1000;

interface ContentSyncOptions {
  /** Content held by Grist when the note is opened. */
  initial: string;
  /** Resolves to whether the save succeeded. */
  save: (content: string) => Promise<boolean>;
  /** Show content that was changed elsewhere. */
  show: (content: string) => void;
}

/**
 * Decides when to save a note and when to show changes made elsewhere, without ever
 * replacing text that is not saved yet. Free of React and tiptap: see useContentSync.
 */
export function createContentSync({ initial, save, show }: ContentSyncOptions) {
  let draft = initial;
  let latestRemote = initial;
  let handledRemote = initial;
  let dirty = false;
  let inFlight = 0;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  const applyRemote = () => {
    if (dirty || inFlight > 0 || latestRemote === handledRemote) return;
    handledRemote = latestRemote;
    if (latestRemote === draft) return;
    draft = latestRemote;
    show(latestRemote);
  };

  /** Save now if there is anything to save: on blur, or when leaving the note. */
  const flush = async () => {
    clearTimeout(saveTimer);
    if (!dirty) return;
    dirty = false;
    inFlight += 1;
    if (await save(draft)) {
      setTimeout(() => { inFlight -= 1; applyRemote(); }, ECHO_DELAY_MS);
    } else {
      inFlight -= 1;
      dirty = true; // retried on the next edit, blur or when leaving the note
    }
  };

  return {
    flush,
    /** The user edited the note. */
    edit: (content: string) => {
      draft = content;
      dirty = true;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
    },
    /** Grist sent the content it holds, which may be our own save coming back. */
    receive: (content: string) => {
      latestRemote = content;
      applyRemote();
    },
  };
}
