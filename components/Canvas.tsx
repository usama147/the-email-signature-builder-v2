import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { RowItem } from '../types';
import { CanvasRow } from './CanvasRow';
import { useCanvas } from './CanvasContext';

interface CanvasProps {
  rows: RowItem[];
  maxWidth: number;
  /** Outline rows and columns and label them, so the structure is always visible. */
  showGuides?: boolean;
  onPickTemplate?: () => void;
}

/** The editable signature. Drawn like the email output, with outlines only on hover and selection. */
export function Canvas({ rows, maxWidth, showGuides = true, onPickTemplate }: CanvasProps) {
  const { setNodeRef, isOver } = useDroppable({ id: 'root' });
  const canvas = useCanvas();
  const rowIds = React.useMemo(() => rows.map(r => r.id), [rows]);
  const gap = canvas.tableProperties.cellSpacing || 0;

  return (
    <div
      ref={setNodeRef}
      className={`canvas-root relative ${showGuides ? 'show-guides' : ''} ${isOver ? 'canvas-drop-active' : ''}`}
      style={{ width: maxWidth > 0 ? maxWidth : '100%', minHeight: 96, display: 'flex', flexDirection: 'column', gap }}
      // Links inside the signature shouldn't open while editing.
      onClickCapture={e => {
        if ((e.target as HTMLElement).closest('a')) e.preventDefault();
      }}
      onClick={() => canvas.select(null)}
    >
      <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
        {rows.length > 0 ? (
          rows.map(row => <CanvasRow key={row.id} row={row} />)
        ) : (
          <div className="canvas-empty-cell" style={{ minHeight: 140, flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <span>Your signature is empty. Click anything under “Add” to start, or drag it here.</span>
            {onPickTemplate && (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  onPickTemplate();
                }}
                style={{ font: 'inherit', fontWeight: 600, color: '#3355D6', background: 'none', border: 0, cursor: 'pointer', textDecoration: 'underline' }}
              >
                Or start from a template
              </button>
            )}
          </div>
        )}
      </SortableContext>
    </div>
  );
}
