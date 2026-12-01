import React from 'react';
import { ComponentType, RowItem, SelectableItem } from '../types';
import { findPath } from '../utils/itemUtils';
import { ArrowDownIcon, ArrowUpIcon, ArrowLeftIcon, ArrowRightIcon, ChevronRightIcon, DuplicateIcon, TrashIcon } from './ui/icons';
import { useCanvas } from './CanvasContext';
import { itemName, typeLabel } from './itemMeta';
import { useFieldContext } from '../state/FieldContext';

interface SelectionBarProps {
  rows: RowItem[];
}

/**
 * Sits above the signature instead of on top of it. Shows where the selected part lives
 * (row › column › part) so any level is one click away, plus move, duplicate and delete.
 */
export function SelectionBar({ rows }: SelectionBarProps) {
  const canvas = useCanvas();
  const { labelFor } = useFieldContext();
  const path = canvas.selectedId ? findPath(rows, canvas.selectedId) : [];
  const selected = path[path.length - 1] as SelectableItem | undefined;

  if (!selected) {
    return (
      <div className="flex min-h-[44px] items-center rounded-xl border border-dashed border-line-strong px-3 text-[13px] text-ink-3">
        Click any part of the signature to select it. Row and column labels select the whole row or column.
      </div>
    );
  }

  const parent = path[path.length - 2];
  const isCell = selected.type === 'cell';
  // Columns sit side by side; parts in a column laid out as a row also run left to right.
  const horizontal = isCell || (parent?.type === 'cell' && parent.direction === 'row');
  const pos = canvas.position(selected.id);
  const first = !pos || pos.index === 0;
  const last = !pos || pos.index === pos.count - 1;
  const parentRow = isCell ? (path[path.length - 2] as RowItem | undefined) : undefined;
  const canDelete = !isCell || (parentRow?.type === ComponentType.Row && parentRow.cells.length > 1);
  const nameOf = (item: SelectableItem) => (item.type === 'cell' ? item.displayName || 'Column' : itemName(item, labelFor));
  const name = nameOf(selected);

  return (
    <div className="flex min-h-[44px] flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-2 py-1.5" role="toolbar" aria-label={`${name} actions`}>
      <nav aria-label="Selected part" className="min-w-0 flex-1">
        <ol className="flex min-w-0 flex-wrap items-center gap-0.5 text-[13px]">
          {path.map((item, i) => {
            const isLast = i === path.length - 1;
            return (
              <li key={item.id} className="flex min-w-0 items-center gap-0.5">
                {i > 0 && <ChevronRightIcon size={14} className="flex-none text-ink-3" />}
                <button
                  type="button"
                  onClick={() => canvas.select(item.id)}
                  aria-current={isLast ? 'true' : undefined}
                  className={`max-w-[180px] truncate rounded-md px-1.5 py-1 ${isLast ? 'bg-accent-soft font-semibold text-accent-soft-ink' : 'text-ink-2 hover:bg-muted hover:text-ink'}`}
                  title={`${typeLabel(item)}: ${nameOf(item)}`}
                >
                  {nameOf(item)}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="flex flex-none items-center gap-0.5">
        <button type="button" className="btn btn-quiet btn-icon btn-sm" aria-label={horizontal ? 'Move left' : 'Move up'} title={horizontal ? 'Move left' : 'Move up'} disabled={first} onClick={() => canvas.move(selected.id, -1)}>
          {horizontal ? <ArrowLeftIcon /> : <ArrowUpIcon />}
        </button>
        <button type="button" className="btn btn-quiet btn-icon btn-sm" aria-label={horizontal ? 'Move right' : 'Move down'} title={horizontal ? 'Move right' : 'Move down'} disabled={last} onClick={() => canvas.move(selected.id, 1)}>
          {horizontal ? <ArrowRightIcon /> : <ArrowDownIcon />}
        </button>
        {!isCell && (
          <button type="button" className="btn btn-quiet btn-icon btn-sm" aria-label={`Duplicate ${name}`} title="Duplicate (⌘D)" onClick={() => canvas.duplicate(selected.id)}>
            <DuplicateIcon />
          </button>
        )}
        {canDelete && (
          <button type="button" className="btn btn-quiet btn-icon btn-sm btn-danger" aria-label={`Delete ${name}`} title="Delete (Delete key)" onClick={() => canvas.remove(selected.id)}>
            <TrashIcon />
          </button>
        )}
      </div>
    </div>
  );
}
