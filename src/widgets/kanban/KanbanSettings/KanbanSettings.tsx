import { WidgetSettings } from '@lib';
import type { KanbanConfig } from '../types';
import { validateConfig } from '../validateConfig';

const PLACEHOLDER: KanbanConfig = {
  statuses: ['Statut A', 'Statut B'],
  doneStatuses: ['Statut B'],
  columns: {
    status: 'MaColonneStatut',
    title: 'MaColonneTitre',
    subtitle: 'MaColonneSousTitre',
    badges: [
      { key: 'MaColonneBadge', icon: 'label' },
    ],
    dueDate: 'MaColonneEcheance',
    assignee: 'MaColonneResponsable',
  },
};

export function KanbanSettings({ onDone }: { onDone: () => void }) {
  return (
    <WidgetSettings
      title="Configuration du kanban"
      placeholder={JSON.stringify(PLACEHOLDER, null, 2)}
      validate={validateConfig}
      onDone={onDone}
    />
  );
}
