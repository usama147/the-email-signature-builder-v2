import { createContext, useContext } from 'react';
import { TableProperties } from '../types';

export interface CanvasActions {
  selectedId: string | null;
  select: (id: string | null) => void;
  remove: (id: string) => void;
  move: (id: string, delta: -1 | 1) => void;
  duplicate: (id: string) => void;
  position: (id: string) => { index: number; count: number } | null;
  tableProperties: TableProperties;
}

export const CanvasContext = createContext<CanvasActions | null>(null);

export function useCanvas(): CanvasActions {
  const value = useContext(CanvasContext);
  if (!value) throw new Error('useCanvas must be used inside the canvas');
  return value;
}
