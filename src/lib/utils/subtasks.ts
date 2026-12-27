export interface Subtask { text: string; done: boolean }

/** Decode the JSON list of subtasks kept in a Text cell. Empty when there is none or it is malformed. */
export function parseSubtasks(raw: unknown): Subtask[] {
  try {
    const parsed = JSON.parse(typeof raw === 'string' ? raw : '[]');
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // malformed JSON
  }
  return [];
}
