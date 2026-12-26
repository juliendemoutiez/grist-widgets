import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { ScreenEntry, ScreenName } from '../types';

interface NavigationContextValue {
  stack: ScreenEntry[];
  push: (screen: ScreenName, props?: Record<string, unknown>) => void;
  pop: () => void;
  resetToRoot: () => void;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components -- hook and provider belong together
export function useNavigation() {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation must be used within NavigationProvider');
  return ctx;
}

interface NavigationProviderProps {
  initialScreen: ScreenName;
  children: ReactNode;
}

export function NavigationProvider({ initialScreen, children }: NavigationProviderProps) {
  const [stack, setStack] = useState<ScreenEntry[]>([{ screen: initialScreen }]);

  const push = useCallback((screen: ScreenName, props?: Record<string, unknown>) => {
    setStack(prev => [...prev, { screen, props }]);
  }, []);

  const pop = useCallback(() => {
    setStack(prev => {
      if (prev.length <= 1) return prev;
      return prev.slice(0, -1);
    });
  }, []);

  const resetToRoot = useCallback(() => {
    setStack(prev => prev.length <= 1 ? prev : [prev[0]]);
  }, []);

  return (
    <NavigationContext.Provider value={{ stack, push, pop, resetToRoot }}>
      {children}
    </NavigationContext.Provider>
  );
}
