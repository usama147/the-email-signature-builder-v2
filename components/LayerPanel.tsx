import React, { useState } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { RowItem, SelectableItem } from '../types';
import { findContainerId, findItem, insertItem, removeItem } from '../utils/itemUtils';
import { ChevronDownIcon, ChevronRightIcon, GripIcon } from './ui/icons';
import { TYPE_META, itemName, typeLabel } from './itemMeta';
import { useFieldContext } from '../state/FieldContext';

interface LayerPanelProps {
  rows: RowItem[];
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  updateItem: (id: string, updates: any) => void;
  setRows: (newRows: RowItem[]) => void;
}

function LayerRow({
  item, depth, isSelected, isExpanded, hasChildren, onSelect, onToggle, onRename,
}: {
  item: SelectableItem; depth: number; isSelected: boolean; isExpanded: boolean; hasChildren: boolean;
  onSelect: () => void; onToggle: () => void; onRename: (name: string) => void;
}) {
  const { labelFor } = useFieldContext();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [editing, setEditing] = useState(false);
  const name = item.type === 'cell' ? item.displayName || 'Column' : itemName(item, labelFor);
  const [draft, setDraft] = useState(name);
  const Icon = TYPE_META[item.type]?.icon;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.5 : 1, paddingLeft: depth * 12 }}
      className="group flex items-center gap-1"
    >
      {hasChildren ? (
        <button type="button" onClick={onToggle} aria-label={isExpanded ? `Collapse ${name}` : `Expand ${name}`} aria-expanded={isExpanded} className="flex h-7 w-6 flex-none items-center justify-center rounded text-ink-3 hover:text-ink">
          {isExpanded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
        </button>
      ) : (
        <span className="w-6 flex-none" />
      )}
      {editing ? (
        <input
          autoFocus
          aria-label="Layer name"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={() => {
            onRename(draft.trim());
            setEditing(false);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            if (e.key === 'Escape') setEditing(false);
          }}
          className="input-field !min-h-[32px] !py-1 text-[13px]"
        />
      ) : (
        <button
          type="button"
          onClick={onSelect}
          onDoubleClick={() => {
            setDraft(name);
            setEditing(true);
          }}
          aria-pressed={isSelected}
          title="Double-click to rename"
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors ${isSelected ? 'bg-accent-soft text-accent-soft-ink font-medium' : 'text-ink-2 hover:bg-muted hover:text-ink'}`}
        >
          {Icon && <Icon size={15} className="flex-none opacity-80" />}
          <span className="truncate">{name}</span>
          {typeLabel(item) !== name && <span className={`ml-auto flex-none text-[11px] ${isSelected ? '' : 'text-ink-3'}`}>{typeLabel(item)}</span>}
        </button>
      )}
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${name}`}
        className="flex h-7 w-6 flex-none cursor-grab items-center justify-center rounded text-ink-3 opacity-0 hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
      >
        <GripIcon size={14} strokeWidth={3} />
      </button>
    </div>
  );
}

/** Every part of the signature as a list, for selecting things that are hard to click on the canvas. */
export function LayerPanel({ rows, selectedItemId, setSelectedItemId, updateItem, setRows }: LayerPanelProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeContainerId = findContainerId(rows, active.id as string);
    const overContainerId = findContainerId(rows, over.id as string);
    if (!activeContainerId || !overContainerId) return;

    if (activeContainerId === overContainerId) {
      const reorder = (items: any[]): any[] => {
        const a = items.findIndex(i => i.id === active.id);
        const b = items.findIndex(i => i.id === over.id);
        if (a !== -1 && b !== -1) return arrayMove(items, a, b);
        return items.map(item => {
          if (item.type === 'row' || item.type === 'container') return { ...item, cells: reorder(item.cells) };
          if (item.type === 'cell') return { ...item, items: reorder(item.items) };
          return item;
        });
      };
      setRows(reorder(rows));
      return;
    }
    const [withoutItem, moved] = removeItem(rows, active.id as string);
    // Columns can only be reordered within their own row.
    if (moved && moved.type !== 'cell') {
      const next = insertItem(withoutItem, moved, over.id as string);
      if (findItem(next, active.id as string)) setRows(next);
    }
  };

  const renderItem = (item: any, depth: number): React.ReactNode => {
    const children: any[] = item.cells || item.items || [];
    // A group's single column adds nothing to the list, so its items are shown directly under the group.
    const skipCell = item.type === 'container' && children.length === 1;
    const visibleChildren = skipCell ? children[0].items : children;
    const hasChildren = visibleChildren.length > 0;
    const isExpanded = !collapsed[item.id];
    return (
      <React.Fragment key={item.id}>
        <LayerRow
          item={item}
          depth={depth}
          isSelected={selectedItemId === item.id}
          isExpanded={isExpanded}
          hasChildren={hasChildren}
          onSelect={() => setSelectedItemId(item.id)}
          onToggle={() => setCollapsed(c => ({ ...c, [item.id]: isExpanded }))}
          onRename={name => updateItem(item.id, { displayName: name || undefined })}
        />
        {hasChildren && isExpanded && (
          <SortableContext items={visibleChildren.map((c: any) => c.id)} strategy={verticalListSortingStrategy}>
            {visibleChildren.map((child: any) => renderItem(child, depth + 1))}
          </SortableContext>
        )}
      </React.Fragment>
    );
  };

  if (rows.length === 0) {
    return <p className="field-help px-1">Nothing here yet. Add something and it will be listed here.</p>;
  }

  return (
    <div>
      <p className="field-help !mt-0 mb-3 px-1">Click to select. Drag the handle to reorder, or double-click to rename.</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={rows.map(r => r.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-0.5">{rows.map(row => renderItem(row, 0))}</div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
