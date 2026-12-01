import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { RowItem, ContainerItem, ComponentType } from '../types';
import { CanvasCell } from './CanvasCell';
import { useCanvas } from './CanvasContext';
import { itemName } from './itemMeta';
import { useFieldContext } from '../state/FieldContext';

interface CanvasRowProps {
  row: RowItem | ContainerItem;
}

/** A row of columns, or a group (a row with one column). */
export function CanvasRow({ row }: CanvasRowProps) {
  const canvas = useCanvas();
  const { labelFor } = useFieldContext();
  const { listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: row.id });
  const isSelected = canvas.selectedId === row.id;
  const isContainer = row.type === ComponentType.Container;
  const label = itemName(row, labelFor);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isSelected ? 10 : undefined,
    display: 'flex',
    width: '100%',
    gap: `${canvas.tableProperties.cellSpacing || 0}px`,
    borderTop: `${row.borders.borderTop}px solid ${row.borders.borderColor}`,
    borderRight: `${row.borders.borderRight}px solid ${row.borders.borderColor}`,
    borderBottom: `${row.borders.borderBottom}px solid ${row.borders.borderColor}`,
    borderLeft: `${row.borders.borderLeft}px solid ${row.borders.borderColor}`,
    borderRadius: `${row.borders.borderRadius}px`,
    paddingTop: `${row.paddingTop || 0}px`,
    paddingBottom: `${row.paddingBottom || 0}px`,
    background: row.backgroundColor || 'transparent',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`canvas-row ${isSelected ? 'is-selected' : ''}`}
      role="group"
      tabIndex={0}
      aria-label={`${isContainer ? 'Group' : 'Columns'}: ${label}`}
      onClick={e => {
        e.stopPropagation();
        canvas.select(row.id);
      }}
      onKeyDown={e => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          canvas.select(row.id);
        }
      }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...listeners}
        className="canvas-guide-label canvas-row-label"
        title="Click to select, drag to move"
        aria-label={`Select ${isContainer ? 'group' : 'row'} ${label}`}
        onClick={e => {
          e.stopPropagation();
          canvas.select(row.id);
        }}
      >
        {isContainer ? 'Group' : 'Row'}{['Row', 'Columns', 'Group', 'Container'].includes(label) ? '' : ` · ${label}`}
      </button>
      {row.cells.map(cell => (
        <div key={cell.id} style={cell.width > 0 ? { flex: `0 0 ${cell.width}px`, minWidth: 0 } : { flex: '1 1 0%', minWidth: 0 }}>
          <CanvasCell cell={cell} showLabel={!isContainer} />
        </div>
      ))}
    </div>
  );
}
