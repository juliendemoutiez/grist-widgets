export const NAME_COL = 'Nom';
export const DONE_COL = 'Terminee';
export const DUE_COL = 'Date_d_echeance';
export const PROJET_COL = 'Projet';
export const LISTE_COL = 'Liste';
export const SUPPRIME_COL = 'Supprimee';
export const ORDRE_COL = 'Ordre';
export const COMPLETION_COL = 'Terminee_le';
export const SUBTASKS_COL = 'Sous_taches';
export const ETIQUETTES_COL = 'Etiquettes';
export const PRIORITE_COL = 'Priorite';

export const INBOX = 'Boîte de réception';
export const TODAY = "Aujourd'hui";
export const UPCOMING = 'Prochainement';
export const DONE = 'Terminées';

/** TODAY and UPCOMING are also the values of the Liste column; the two other sections are computed. */
export const SECTIONS = [
  { id: INBOX, icon: 'inbox' },
  { id: TODAY, icon: 'today' },
  { id: UPCOMING, icon: 'schedule' },
  { id: DONE, icon: 'check_circle' },
] as const;

export type SectionId = typeof SECTIONS[number]['id'];

export const sectionIcon = (id: SectionId) => SECTIONS.find((s) => s.id === id)!.icon;

/** Priorities, highest first. */
export const PRIORITIES = ['P1', 'P2', 'P3'];
export const PRIORITY_COLORS: Record<string, string> = { P1: '#ef4444', P2: '#f97316', P3: '#3b82f6' };

export const DEFAULT_NAME = 'Nouvelle tâche';
export const NAME_PLACEHOLDER = 'Nouvelle tâche...';
