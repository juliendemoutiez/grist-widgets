import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import './error-boundary.scss';
import { Button } from './Button';

/** Shows a readable message instead of a blank widget when rendering crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Widget] render failed:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="error-boundary" role="alert">
        <p>Une erreur empêche l'affichage de ce widget.</p>
        <Button size="small" onClick={() => window.location.reload()}>Recharger</Button>
      </div>
    );
  }
}
