import React from 'react';
import { ArrowDownIcon, ArrowUpIcon, ArrowLeftIcon, ArrowRightIcon, DuplicateIcon, GripIcon, TrashIcon } from './ui/icons';
import { useCanvas } from './CanvasContext';

interface SelectionToolbarProps {
  id: string;
  /** The kind of part, shown on the toolbar ("Text"). */
  label: string;
  /** Its own name, used in button labels for screen readers ("Delete Name"). */
  name: string;
  drag?: { ref: (el: HTMLElement | null) => void; listeners?: Record<string, any> };
  horizontal?: boolean;
  allowMove?: boolean;
  allowDuplicate?: boolean;
  allowDelete?: boolean;
}

/** The small dark toolbar above the selected part. Delete lives only here, never on hover. */
export function SelectionToolbar({ id, label, name, drag, horizontal, allowMove = true, allowDuplicate = true, allowDelete = true }: SelectionToolbarProps) {
  const canvas = useCanvas();
  const pos = canvas.position(id);
  const first = !pos || pos.index === 0;
  const last = !pos || pos.index === pos.count - 1;

  return (
    <div
      className="canvas-toolbar"
      role="toolbar"
      aria-label={`${name} actions`}
      onClick={e => e.stopPropagation()}
      onPointerDown={e => e.stopPropagation()}
      onKeyDown={e => e.stopPropagation()}
    >
      {drag && (
        <button type="button" className="grip" ref={drag.ref} {...drag.listeners} aria-label={`Drag ${name} to move it`} title="Drag to move">
          <GripIcon size={16} strokeWidth={3} />
        </button>
      )}
      <span className="tb-label">{label}</span>
      {allowMove && (
        <>
          <button type="button" aria-label={horizontal ? 'Move left' : 'Move up'} title={horizontal ? 'Move left' : 'Move up'} disabled={first} onClick={() => canvas.move(id, -1)}>
            {horizontal ? <ArrowLeftIcon size={16} /> : <ArrowUpIcon size={16} />}
          </button>
          <button type="button" aria-label={horizontal ? 'Move right' : 'Move down'} title={horizontal ? 'Move right' : 'Move down'} disabled={last} onClick={() => canvas.move(id, 1)}>
            {horizontal ? <ArrowRightIcon size={16} /> : <ArrowDownIcon size={16} />}
          </button>
        </>
      )}
      {allowDuplicate && (
        <button type="button" aria-label={`Duplicate ${name}`} title="Duplicate (⌘D)" onClick={() => canvas.duplicate(id)}>
          <DuplicateIcon size={16} />
        </button>
      )}
      {allowDelete && (
        <button type="button" className="danger" aria-label={`Delete ${name}`} title="Delete (Delete key)" onClick={() => canvas.remove(id)}>
          <TrashIcon size={16} />
        </button>
      )}
    </div>
  );
}
