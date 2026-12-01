import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, horizontalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Cell, SignatureItem, RowItem, ComponentType } from '../types';
import { TextComponent, ImageComponent, SocialsComponent, IconsComponent, SpacerComponent, DividerComponent, ButtonComponent } from './signature-components';
import { CanvasRow } from './CanvasRow';
import { useCanvas } from './CanvasContext';
import { itemName, typeLabel } from './itemMeta';
import { useFieldContext } from '../state/FieldContext';

function ItemNode({ item, horizontal }: { item: SignatureItem; horizontal: boolean }) {
  const canvas = useCanvas();
  const { labelFor } = useFieldContext();
  const { listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const isSelected = canvas.selectedId === item.id;
  const isFullWidth = item.type === ComponentType.Spacer || item.type === ComponentType.Divider;
  const name = itemName(item, labelFor);
  const kind = typeLabel(item);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isSelected ? 10 : undefined,
    position: 'relative',
    alignSelf: isFullWidth ? 'stretch' : undefined,
    paddingTop: item.paddingTop ?? 0,
    paddingRight: item.paddingRight ?? 0,
    paddingBottom: item.paddingBottom ?? 0,
    paddingLeft: item.paddingLeft ?? 0,
  };

  const content = (() => {
    switch (item.type) {
      case ComponentType.Text: return <TextComponent {...item} />;
      case ComponentType.Image: return <ImageComponent {...item} />;
      case ComponentType.Socials: return <SocialsComponent {...item} />;
      case ComponentType.Icons: return <IconsComponent {...item} />;
      case ComponentType.Spacer: return <SpacerComponent {...item} />;
      case ComponentType.Divider: return <DividerComponent {...item} />;
      case ComponentType.Button: return <ButtonComponent {...item} />;
      default: return null;
    }
  })();

  return (
    <div ref={setNodeRef} style={style}>
      <div style={{ position: 'relative', width: isFullWidth ? '100%' : undefined }}>
        <div
          ref={setActivatorNodeRef}
          className={`canvas-item ${isSelected ? 'is-selected' : ''}`}
          role="button"
          tabIndex={0}
          aria-pressed={isSelected}
          aria-label={`${kind}: ${name}`}
          onPointerDown={listeners?.onPointerDown as React.PointerEventHandler<HTMLDivElement> | undefined}
          onClick={e => {
            e.stopPropagation();
            canvas.select(item.id);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              canvas.select(item.id);
            }
          }}
          style={{ minHeight: item.type === ComponentType.Spacer ? 8 : undefined }}
        >
          {content}
        </div>
      </div>
    </div>
  );
}

interface CanvasCellProps {
  cell: Cell;
  /** Groups have a single column, so their column label adds nothing. */
  showLabel: boolean;
}

export function CanvasCell({ cell, showLabel }: CanvasCellProps) {
  const canvas = useCanvas();
  const { setNodeRef, isOver } = useDroppable({ id: cell.id });
  const itemIds = React.useMemo(() => cell.items.map(i => i.id), [cell.items]);
  const isSelected = canvas.selectedId === cell.id;
  const isRow = cell.direction === 'row';

  let justifyContent = cell.justifyContent;
  let alignItems = cell.alignItems;
  if (!justifyContent) {
    justifyContent = isRow
      ? (cell.hAlign === 'center' ? 'center' : cell.hAlign === 'right' ? 'flex-end' : 'flex-start')
      : (cell.vAlign === 'middle' ? 'center' : cell.vAlign === 'bottom' ? 'flex-end' : 'flex-start');
  }
  if (!alignItems) {
    alignItems = isRow
      ? (cell.vAlign === 'middle' ? 'center' : cell.vAlign === 'bottom' ? 'flex-end' : 'flex-start')
      : (cell.hAlign === 'center' ? 'center' : cell.hAlign === 'right' ? 'flex-end' : 'flex-start');
  }

  const style: React.CSSProperties = {
    display: 'flex',
    flexDirection: isRow ? 'row' : 'column',
    flexWrap: 'wrap',
    justifyContent,
    alignItems,
    height: cell.height ? `${cell.height}px` : '100%',
    borderTop: `${cell.borders.borderTop}px solid ${cell.borders.borderColor}`,
    borderRight: `${cell.borders.borderRight}px solid ${cell.borders.borderColor}`,
    borderBottom: `${cell.borders.borderBottom}px solid ${cell.borders.borderColor}`,
    borderLeft: `${cell.borders.borderLeft}px solid ${cell.borders.borderColor}`,
    borderRadius: `${cell.borders.borderRadius}px`,
    padding: `${cell.paddingTop ?? 0}px ${cell.paddingRight ?? 0}px ${cell.paddingBottom ?? 0}px ${cell.paddingLeft ?? 0}px`,
    background: cell.backgroundColor || 'transparent',
    zIndex: isSelected ? 10 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      className={`canvas-cell ${isSelected ? 'is-selected' : ''} ${isOver ? 'canvas-drop-active' : ''}`}
      style={style}
      onClick={e => {
        e.stopPropagation();
        canvas.select(cell.id);
      }}
    >
      {showLabel && (
        <button
          type="button"
          className="canvas-guide-label canvas-cell-label"
          aria-label={`Select column ${cell.displayName || ''}`.trim()}
          onClick={e => {
            e.stopPropagation();
            canvas.select(cell.id);
          }}
        >
          {cell.displayName || 'Column'}
        </button>
      )}
      <SortableContext items={itemIds} strategy={isRow ? horizontalListSortingStrategy : verticalListSortingStrategy}>
        {cell.items.length > 0 ? (
          cell.items.map(item =>
            item.type === ComponentType.Row || item.type === ComponentType.Container ? (
              <div key={item.id} style={{ alignSelf: 'stretch' }}>
                <CanvasRow row={item as RowItem} />
              </div>
            ) : (
              <ItemNode key={item.id} item={item} horizontal={isRow} />
            )
          )
        ) : (
          <div className="canvas-empty-cell">Empty column. Select it, then click something under “Add”.</div>
        )}
      </SortableContext>
    </div>
  );
}
