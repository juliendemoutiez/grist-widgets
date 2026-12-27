import './index.scss';
import { useGrist } from '@lib';
import { KanbanBoard } from './board/KanbanBoard';
import { KanbanSettings } from './config/KanbanSettings';
import { isValidConfig } from './config/validateConfig';

export function KanbanWidget() {
  const { widgetOptions, optionsLoaded, isConfiguringWidget, setIsConfiguringWidget } = useGrist();

  // Without this, the settings form flashes and takes the focus on every load.
  if (!optionsLoaded) return null;

  if (isConfiguringWidget || !isValidConfig(widgetOptions)) {
    return <KanbanSettings onDone={() => setIsConfiguringWidget(false)} />;
  }

  return (
    <div className="kanban-layout">
      <KanbanBoard
        statuses={widgetOptions.statuses}
        doneStatuses={widgetOptions.doneStatuses}
        columns={widgetOptions.columns}
      />
    </div>
  );
}
