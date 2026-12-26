import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/reset.scss';
import '../../styles/globals.scss';
import { ErrorBoundary, GristProvider, TooltipProvider } from '@lib';
import { TodoWidget } from './TodoWidget';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <TooltipProvider delayDuration={300}>
        <GristProvider allowSelectBy>
          <TodoWidget />
        </GristProvider>
      </TooltipProvider>
    </ErrorBoundary>
  </StrictMode>,
);
