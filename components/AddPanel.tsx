import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { ComponentType } from '../types';
import { ADD_GROUPS, TYPE_META } from './itemMeta';

function AddTile({ type, onAdd }: { type: ComponentType; onAdd: (type: ComponentType) => void }) {
  const meta = TYPE_META[type];
  const Icon = meta.icon;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: type,
    data: { isSidebarItem: true, type },
  });
  // Keyboard users add with Enter, so the drag sensor's keyboard handling (and its role) are left off.
  const { role: _role, tabIndex: _tabIndex, ...dragAttributes } = attributes;
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...dragAttributes}
      onPointerDown={listeners?.onPointerDown as React.PointerEventHandler<HTMLButtonElement> | undefined}
      onClick={() => onAdd(type)}
      className="group flex w-full items-center gap-3 rounded-[10px] border border-transparent p-1.5 pr-2 text-left transition-colors hover:border-line hover:bg-subtle active:bg-muted"
      style={{ opacity: isDragging ? 0.5 : 1 }}
    >
      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-muted text-ink">
        <Icon />
      </span>
      <span className="min-w-0">
        <span className="block text-[14px] font-medium text-ink">{meta.label}</span>
        <span className="block truncate text-[12px] text-ink-3">{meta.hint}</span>
      </span>
    </button>
  );
}

/** Click a part to add it under the selection, or drag it onto the signature. */
export function AddPanel({ onAdd }: { onAdd: (type: ComponentType) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="field-help !mt-0 px-1">Click to add it under the selected part, or drag it onto the signature.</p>
      {ADD_GROUPS.map(group => (
        <section key={group.title} aria-label={group.title}>
          <h3 className="section-label mb-1 px-1">{group.title}</h3>
          <div className="flex flex-col gap-0.5">
            {group.types.map(type => (
              <AddTile key={type} type={type} onAdd={onAdd} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
