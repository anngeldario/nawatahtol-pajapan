import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { MundoId } from '../types/nahuat';

const STORAGE_KEY = 'nawatahtol_pajapan_mundos_v1';
const VALID_WORLDS: MundoId[] = [
  'alfabeto',
  'cuerpo',
  'familia',
  'laboratorio',
  'juegos',
  'simulador',
];

function readStoredWorlds(): MundoId[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is MundoId => VALID_WORLDS.includes(item as MundoId))),
    );
  } catch {
    return [];
  }
}

function writeStoredWorlds(worlds: MundoId[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(worlds));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

interface ProgressContextValue {
  completedWorlds: MundoId[];
  completedCount: number;
  totalWorlds: number;
  markWorldVisited: (id: MundoId) => void;
  isWorldCompleted: (id: MundoId) => boolean;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | undefined>(undefined);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [completedWorlds, setCompletedWorlds] = useState<MundoId[]>(() => readStoredWorlds());

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setCompletedWorlds(readStoredWorlds());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const markWorldVisited = useCallback((id: MundoId) => {
    setCompletedWorlds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      writeStoredWorlds(next);
      return next;
    });
  }, []);

  const isWorldCompleted = useCallback(
    (id: MundoId) => completedWorlds.includes(id),
    [completedWorlds],
  );

  const resetProgress = useCallback(() => {
    setCompletedWorlds([]);
    writeStoredWorlds([]);
  }, []);

  return (
    <ProgressContext.Provider
      value={{
        completedWorlds,
        completedCount: completedWorlds.length,
        totalWorlds: VALID_WORLDS.length,
        markWorldVisited,
        isWorldCompleted,
        resetProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress debe usarse dentro de ProgressProvider');
  }
  return ctx;
}
