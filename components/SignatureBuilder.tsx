import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  CollisionDetection,
  pointerWithin,
  rectIntersection,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { BuilderState, ComponentType, CreationMode, CustomFont, RowItem, SelectableItem, SignatureItem, SignatureTemplate } from '../types';
import { Canvas } from './Canvas';
import { CanvasContext, CanvasActions } from './CanvasContext';
import { PropertiesPanel } from './PropertiesPanel';
import { AddPanel } from './AddPanel';
import { LayerPanel } from './LayerPanel';
import { TemplateLibrary } from './TemplateLibrary';
import { SaveTemplateModal } from './SaveTemplateModal';
import { WysiwygEditor } from './WysiwygEditor';
import { createNewItem } from '../utils/itemFactory';
import {
  addItemNear, duplicateItem, findContainerId, findItem, insertItem, moveItem, removeItem, siblingPosition, updateItem, wrapInContainer,
} from '../utils/itemUtils';
import { generateSignatureHtml, resolveMappings } from '../utils/htmlGenerator';
import { FieldContextValue, FieldProvider } from '../state/FieldContext';
import { TYPE_META, itemName, typeLabel } from './itemMeta';
import { SelectionBar } from './SelectionToolbar';
import { PreviewPanel } from './PreviewPanel';
import { useToast } from './ui/Toast';
import {
  BookmarkIcon, CloseIcon, ColumnsIcon, FolderIcon, LayersIcon, MailIcon, MonitorIcon, PhoneDeviceIcon, PlusIcon, RedoIcon, TrashIcon, UndoIcon,
} from './ui/icons';

interface SignatureBuilderProps {
  mode: CreationMode;
  builderState: BuilderState;
  setBuilderState: (updater: React.SetStateAction<BuilderState>) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  savedColors: string[];
  setSavedColors: (updater: React.SetStateAction<string[]>) => void;
  customFonts: CustomFont[];
  setCustomFonts: (updater: React.SetStateAction<CustomFont[]>) => void;
  fields: FieldContextValue;
  savedTemplates?: SignatureTemplate[];
  setSavedTemplates?: (updater: React.SetStateAction<SignatureTemplate[]>) => void;
  /** Applies a template from the library. Defaults to replacing the design directly. */
  onLoadTemplate?: (template: SignatureTemplate) => void;
  /** Extra controls for the canvas toolbar, like the person switcher in bulk mode. */
  toolbarStart?: React.ReactNode;
  /** Shown above the canvas toolbar, e.g. the template name. */
  templateLabel?: React.ReactNode;
  /** Who the preview is filled in for (bulk mode). */
  personLabel?: string;
  /** Turns edited HTML code back into the design; returns an error message or null. Omit to make the code read-only. */
  onApplyHtml?: (html: string) => string | null;
}

const isEditableTarget = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
};

function useIsDesktop() {
  const query = '(min-width: 1024px)';
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return matches;
}

/** Finds the row or column that holds an item, so Escape can select "one level up". */
function findParentId(rows: RowItem[], id: string): string | null {
  const containerId = findContainerId(rows, id);
  if (!containerId || containerId === 'root') return null;
  return containerId;
}

export function SignatureBuilder({
  mode,
  builderState,
  setBuilderState,
  undo,
  redo,
  canUndo,
  canRedo,
  savedColors,
  setSavedColors,
  customFonts,
  setCustomFonts,
  fields,
  savedTemplates,
  setSavedTemplates,
  onLoadTemplate,
  toolbarStart,
  templateLabel,
  personLabel,
  onApplyHtml,
}: SignatureBuilderProps) {
  const { rows, maxWidth, tableProperties } = builderState;
  const toast = useToast();
  const isDesktop = useIsDesktop();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<'add' | 'layers'>('add');
  const [mobileSheet, setMobileSheet] = useState<'add' | 'layers' | null>(null);
  const [device, setDevice] = useState<'computer' | 'phone'>('computer');
  const [showGuides, setShowGuides] = useState<boolean>(() => {
    try {
      return localStorage.getItem('esb-guides') !== 'off';
    } catch {
      return true;
    }
  });
  const toggleGuides = () => {
    setShowGuides(current => {
      try {
        localStorage.setItem('esb-guides', current ? 'off' : 'on');
      } catch {
        // Only remembered for this visit.
      }
      return !current;
    });
  };
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [wysiwyg, setWysiwyg] = useState<{ content: string; onSave: (c: string) => void } | null>(null);

  const selectedItem = selectedItemId ? findItem(rows, selectedItemId) : null;
  // Selection can point at something that undo just removed.
  useEffect(() => {
    if (selectedItemId && !selectedItem) setSelectedItemId(null);
  }, [selectedItemId, selectedItem]);

  // Load custom fonts into the page so the canvas shows them.
  useEffect(() => {
    const styleId = 'custom-fonts-style-fontface';
    let tag = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!tag) {
      tag = document.createElement('style');
      tag.id = styleId;
      document.head.appendChild(tag);
    }
    tag.textContent = customFonts
      .filter(font => font.source === 'url')
      .map(font => font.rawCss || `@font-face { font-family: '${font.name}'; src: url('${font.url}'); }`)
      .join('\n');
    customFonts.filter(font => font.source === 'google').forEach(font => {
      const linkId = `google-font-${font.name.replace(/\s+/g, '-')}`;
      let link = document.getElementById(linkId) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      if (link.href !== font.url) link.href = font.url;
    });
  }, [customFonts]);

  const setRows = useCallback((updater: (rows: RowItem[]) => RowItem[]) => {
    setBuilderState(prev => ({ ...prev, rows: updater(prev.rows) }));
  }, [setBuilderState]);

  const labelOf = useCallback((item: SelectableItem) => (item.type === 'cell' ? item.displayName || 'Column' : itemName(item, fields.labelFor)), [fields.labelFor]);

  const deleteItem = useCallback((id: string) => {
    const item = findItem(rows, id);
    if (!item) return;
    const parent = findParentId(rows, id);
    setRows(current => removeItem(current, id)[0] as RowItem[]);
    setSelectedItemId(parent);
    toast({ message: `Deleted “${labelOf(item)}”.`, action: { label: 'Undo', onClick: undo } });
  }, [rows, setRows, toast, undo, labelOf]);

  const duplicate = useCallback((id: string) => {
    let newId: string | null = null;
    setRows(current => {
      const [next, copyId] = duplicateItem(current, id);
      newId = copyId;
      return next;
    });
    // The id comes back from the updater, which runs synchronously inside setState.
    setTimeout(() => newId && setSelectedItemId(newId), 0);
  }, [setRows]);

  const addItem = useCallback((type: ComponentType) => {
    const newItem = createNewItem(type, { maxWidth, tableProperties }) as SignatureItem;
    setRows(current => addItemNear(current, newItem, selectedItemId));
    setSelectedItemId(newItem.id);
    setMobileSheet(null);
    toast({ message: `Added ${TYPE_META[type].label.toLowerCase()}.`, action: { label: 'Undo', onClick: undo } });
  }, [maxWidth, tableProperties, selectedItemId, setRows, toast, undo]);

  const canvasActions: CanvasActions = useMemo(() => ({
    selectedId: selectedItemId,
    select: setSelectedItemId,
    remove: deleteItem,
    move: (id, delta) => setRows(current => moveItem(current, id, delta)),
    duplicate,
    position: id => siblingPosition(rows, id),
    tableProperties,
  }), [selectedItemId, deleteItem, setRows, duplicate, rows, tableProperties]);

  // Keyboard shortcuts while the editor is open.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const mod = e.metaKey || e.ctrlKey;
      const typing = isEditableTarget(e.target);
      if (mod && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y' && !typing) {
        e.preventDefault();
        redo();
        return;
      }
      if (typing) return;
      if (mod && e.key.toLowerCase() === 'd' && selectedItemId) {
        e.preventDefault();
        duplicate(selectedItemId);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedItemId) {
        e.preventDefault();
        deleteItem(selectedItemId);
        return;
      }
      if (e.key === 'Escape' && selectedItemId) {
        setSelectedItemId(findParentId(rows, selectedItemId));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, selectedItemId, deleteItem, duplicate, rows]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  const collisionDetection: CollisionDetection = useCallback(args => {
    const pointer = pointerWithin(args);
    return pointer.length > 0 ? pointer : rectIntersection(args);
  }, []);

  const handleDragStart = (event: DragStartEvent) => setActiveDragId(event.active.id as string);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;
    const activeId = active.id as string;
    const overId = over.id as string;

    if (active.data.current?.isSidebarItem) {
      const newItem = createNewItem(active.id as ComponentType, { maxWidth, tableProperties }) as SignatureItem;
      const structural = newItem.type === ComponentType.Row || newItem.type === ComponentType.Container;
      setRows(current => {
        const atRoot = structural ? (newItem as RowItem) : (wrapInContainer(newItem) as unknown as RowItem);
        if (overId === 'root') return [...current, atRoot];
        const placed = insertItem(current, newItem, overId);
        return findItem(placed, newItem.id) ? placed : [...current, atRoot];
      });
      setSelectedItemId(newItem.id);
      return;
    }

    if (activeId === overId) return;
    const activeContainerId = findContainerId(rows, activeId);
    const overContainerId = overId === 'root' ? 'root' : findContainerId(rows, overId);
    if (!activeContainerId || !overContainerId) return;

    if (activeContainerId === overContainerId && overId !== 'root') {
      if (activeContainerId === 'root') {
        setRows(current => arrayMove(current, current.findIndex(r => r.id === activeId), current.findIndex(r => r.id === overId)));
        return;
      }
      const reorder = (current: RowItem[]): RowItem[] =>
        current.map(row => ({
          ...row,
          cells: row.cells.map(cell => {
            if (cell.id === activeContainerId) {
              const from = cell.items.findIndex(i => i.id === activeId);
              let to = cell.items.findIndex(i => i.id === overId);
              if (to === -1 && overId === cell.id) to = cell.items.length - 1;
              if (from !== -1 && to !== -1) return { ...cell, items: arrayMove(cell.items, from, to) };
            }
            return {
              ...cell,
              items: cell.items.map(i => (i.type === ComponentType.Row || i.type === ComponentType.Container ? reorder([i as RowItem])[0] : i)),
            };
          }),
        }));
      setRows(reorder);
      return;
    }

    const [withoutItem, moved] = removeItem(rows, activeId);
    if (!moved || moved.type === 'cell') return;
    let next = overId === 'root'
      ? [...withoutItem, moved.type === ComponentType.Row || moved.type === ComponentType.Container ? (moved as RowItem) : (wrapInContainer(moved as SignatureItem) as unknown as RowItem)]
      : insertItem(withoutItem, moved, overId);
    // insertItem can't place some drops (a container into itself). Keep the tree as it was rather than losing the item.
    if (!findItem(next, activeId)) return;
    setRows(() => next);
  };

  const handleMaxWidthChange = (newWidth: number) => {
    setBuilderState(current => {
      const previous = current.maxWidth;
      if (previous === newWidth || newWidth <= 0 || previous <= 0) return { ...current, maxWidth: newWidth };
      const gap = current.tableProperties.cellSpacing || 0;
      return {
        ...current,
        maxWidth: newWidth,
        rows: current.rows.map(row => {
          const gaps = row.cells.length > 1 ? (row.cells.length - 1) * gap : 0;
          const from = previous - gaps;
          const to = newWidth - gaps;
          if (from <= 0 || to <= 0) return row;
          const factor = to / from;
          return { ...row, cells: row.cells.map(cell => ({ ...cell, width: cell.width > 0 ? Math.round(cell.width * factor) : 0 })) };
        }),
      };
    });
  };

  const loadTemplate = (template: SignatureTemplate) => {
    if (onLoadTemplate) onLoadTemplate(template);
    else setBuilderState({ rows: JSON.parse(JSON.stringify(template.rows)), maxWidth: template.maxWidth, tableProperties: { ...template.tableProperties } });
    setSelectedItemId(null);
    setLibraryOpen(false);
    toast({ message: `Now using “${template.name}”.`, action: { label: 'Undo', onClick: undo } });
  };

  const phonePreviewHtml = useMemo(() => {
    if (device !== 'phone') return '';
    const resolved = fields.data ? resolveMappings(rows, fields.data, { pruneEmpty: true }) : rows;
    return generateSignatureHtml(resolved, maxWidth, tableProperties, customFonts);
  }, [device, rows, fields.data, maxWidth, tableProperties, customFonts]);

  const activeItem = activeDragId ? findItem(rows, activeDragId) : null;
  const dragLabel = activeDragId
    ? TYPE_META[activeDragId]?.label ?? (activeItem ? labelOf(activeItem) : '')
    : '';

  const leftPanel = (
    <>
      <div className="seg flex" role="tablist" aria-label="Panel">
        <button type="button" role="tab" aria-selected={leftTab === 'add'} className="seg-btn flex-1" onClick={() => setLeftTab('add')}>
          <PlusIcon /> Add
        </button>
        <button type="button" role="tab" aria-selected={leftTab === 'layers'} className="seg-btn flex-1" onClick={() => setLeftTab('layers')}>
          <LayersIcon /> Layers
        </button>
      </div>
      <div className="mt-4" role="tabpanel">
        {leftTab === 'add' ? (
          <AddPanel onAdd={addItem} />
        ) : (
          <LayerPanel
            rows={rows}
            selectedItemId={selectedItemId}
            setSelectedItemId={id => {
              setSelectedItemId(id);
              setMobileSheet(null);
            }}
            updateItem={(id, updates) => setRows(current => updateItem(current, id, updates))}
            setRows={newRows => setRows(() => newRows)}
          />
        )}
      </div>
    </>
  );

  const settingsPanel = selectedItem ? (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {(() => {
          const Icon = TYPE_META[selectedItem.type]?.icon;
          return Icon ? <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-muted text-ink"><Icon size={16} /></span> : null;
        })()}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold text-ink">{labelOf(selectedItem)}</h2>
          <p className="text-[12px] text-ink-3">{typeLabel(selectedItem)}</p>
        </div>
        <button type="button" className="btn btn-quiet btn-icon btn-sm" aria-label="Done, deselect" title="Done (Esc)" onClick={() => setSelectedItemId(null)}>
          <CloseIcon />
        </button>
      </div>
      <PropertiesPanel
        item={selectedItem}
        updateItem={(id, updates) => setRows(current => updateItem(current, id, updates))}
        csvHeaders={[]}
        maxWidth={maxWidth}
        savedColors={savedColors}
        setSavedColors={setSavedColors}
        customFonts={customFonts}
        setCustomFonts={setCustomFonts}
        onOpenWysiwyg={(content, onSave) => setWysiwyg({ content, onSave })}
        mode={mode}
        tableProperties={tableProperties}
      />
      <button type="button" className="btn btn-quiet btn-danger self-start !px-2" onClick={() => deleteItem(selectedItem.id)}>
        <TrashIcon /> Delete “{labelOf(selectedItem)}”
      </button>
    </div>
  ) : (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-[15px] font-semibold text-ink">Signature settings</h2>
        <p className="field-help">Select any part of the signature to change it.</p>
      </div>
      <div>
        <label htmlFor="sig-width" className="field-label">Width (px)</label>
        <input id="sig-width" type="number" min={240} max={900} className="input-field" value={maxWidth} onChange={e => handleMaxWidthChange(Number(e.target.value))} />
        <p className="field-help">Up to 600 fits most email apps. Columns resize to match.</p>
      </div>
      <div>
        <label htmlFor="sig-gap" className="field-label">Gap between rows and columns (px)</label>
        <input id="sig-gap" type="number" min={0} className="input-field" value={tableProperties.cellSpacing} onChange={e => setBuilderState(p => ({ ...p, tableProperties: { ...p.tableProperties, cellSpacing: Math.max(0, Number(e.target.value)) } }))} />
      </div>
      <div>
        <label htmlFor="sig-border" className="field-label">Border around the signature (px)</label>
        <input id="sig-border" type="number" min={0} className="input-field" value={tableProperties.border} onChange={e => setBuilderState(p => ({ ...p, tableProperties: { ...p.tableProperties, border: Math.max(0, Number(e.target.value)) } }))} />
      </div>
      <div className="notice notice-info flex-col gap-1">
        <p className="font-medium text-ink">Shortcuts</p>
        <p>⌘Z undo · ⇧⌘Z redo · ⌘D duplicate · Delete removes · Esc selects the part around it</p>
      </div>
    </div>
  );

  const fieldsValue = fields;

  return (
    <FieldProvider value={fieldsValue}>
      <CanvasContext.Provider value={canvasActions}>
        <DndContext sensors={sensors} collisionDetection={collisionDetection} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={() => setActiveDragId(null)}>
          <div className="flex flex-col lg:flex-row lg:h-[calc(100dvh-57px)]">
            {isDesktop && (
              <aside aria-label="Add parts and layers" className="w-[272px] flex-none overflow-y-auto border-r border-line bg-surface p-4">
                {leftPanel}
              </aside>
            )}

            <main className="relative min-w-0 flex-1 overflow-y-auto bg-canvas px-3 pb-28 pt-4 sm:px-6 lg:pb-10" style={{ isolation: 'isolate' }}>
              <div className="mx-auto flex max-w-[760px] flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="seg" role="group" aria-label="Preview size">
                      <button type="button" className="seg-btn" aria-pressed={device === 'computer'} onClick={() => setDevice('computer')}>
                        <MonitorIcon /> Computer
                      </button>
                      <button type="button" className="seg-btn" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')}>
                        <PhoneDeviceIcon /> Phone
                      </button>
                    </div>
                    <button type="button" className="btn btn-sm btn-quiet" aria-pressed={showGuides} onClick={toggleGuides} title="Show or hide the outlines of rows and columns" style={showGuides ? { background: 'var(--primary-soft)', color: 'var(--primary-soft-text)' } : undefined}>
                      <ColumnsIcon /> Rows &amp; columns
                    </button>
                    {toolbarStart}
                  </div>
                  <div className="flex items-center gap-1">
                    {templateLabel}
                    <button type="button" className="btn btn-sm btn-quiet" onClick={() => setLibraryOpen(true)}>
                      <FolderIcon /> Templates
                    </button>
                    <button type="button" className="btn btn-sm btn-quiet" onClick={() => setSaveOpen(true)} disabled={rows.length === 0}>
                      <BookmarkIcon /> Save as template
                    </button>
                  </div>
                </div>

                {device === 'computer' && (
                  <div className="sticky top-0 z-20 -mx-1 bg-canvas px-1 py-1">
                    <SelectionBar rows={rows} />
                  </div>
                )}

                {device === 'computer' ? (
                  <div className="paper overflow-hidden">
                    <div className="flex items-center gap-2 border-b border-[#EEF0F3] px-5 py-2.5 text-[12px] text-[#5F6672] sm:px-7">
                      <MailIcon size={14} /> Example email: this is how people will see your signature
                    </div>
                    <div className="px-5 font-[Arial,Helvetica,sans-serif] text-[13px] text-[#374151] sm:px-7">
                      <div className="flex gap-3 border-b border-[#EEF0F3] py-2.5"><span className="w-14 text-[#6B7280]">To</span>Sam Lee</div>
                      <div className="flex gap-3 border-b border-[#EEF0F3] py-2.5"><span className="w-14 text-[#6B7280]">Subject</span>Following up on today’s call</div>
                    </div>
                    <div className="px-5 pb-10 pt-6 sm:px-7" style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 15, lineHeight: 1.55, color: '#1F2937' }}>
                      <p className="mb-3">Hi Sam,</p>
                      <p className="mb-3">Thanks for your time today. I’ve attached the proposal we talked about, and I’m happy to walk you through it whenever suits you.</p>
                      <p>Best regards,</p>
                      <div className="-mx-1 mt-4 overflow-x-auto px-1 pb-2 pt-1">
                        <Canvas rows={rows} maxWidth={maxWidth} showGuides={showGuides} onPickTemplate={() => setLibraryOpen(true)} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto w-full max-w-[390px]">
                    <div className="paper overflow-hidden">
                      <div className="border-b border-[#EEF0F3] px-4 py-2.5 text-[12px] text-[#5F6672]">On a phone (375 px wide). Switch to Computer to edit.</div>
                      <div className="overflow-x-auto px-4 pb-8 pt-5" style={{ width: '100%' }}>
                        <div style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 15, color: '#1F2937' }} className="mb-6">Best regards,</div>
                        <div dangerouslySetInnerHTML={{ __html: phonePreviewHtml }} />
                      </div>
                    </div>
                  </div>
                )}
                {device === 'computer' && rows.length > 0 && (
                  <PreviewPanel builder={builderState} customFonts={customFonts} data={fields.data} mode={mode} personLabel={personLabel} onApplyHtml={onApplyHtml} />
                )}
              </div>
            </main>

            {isDesktop && (
              <aside aria-label="Settings for the selected part" className="w-[340px] flex-none overflow-y-auto border-l border-line bg-surface p-5">
                {settingsPanel}
              </aside>
            )}
          </div>

          {!isDesktop && (
            <>
              {(mobileSheet || selectedItem) && (
                <div className="fixed inset-x-0 bottom-16 z-30 max-h-[52vh] overflow-y-auto rounded-t-2xl border-t border-line bg-surface p-4 shadow-[var(--shadow-3)] sheet-animate-in" role="region" aria-label={mobileSheet ? 'Add parts and layers' : 'Settings for the selected part'}>
                  <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong" aria-hidden="true" />
                  {mobileSheet ? (
                    <>
                      <div className="mb-2 flex justify-end">
                        <button type="button" className="btn btn-sm btn-quiet" onClick={() => setMobileSheet(null)}>Close</button>
                      </div>
                      {leftPanel}
                    </>
                  ) : (
                    settingsPanel
                  )}
                </div>
              )}
              <nav aria-label="Editor tools" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface px-2 pb-[env(safe-area-inset-bottom)]">
                {[
                  { label: 'Add', icon: <PlusIcon size={20} />, onClick: () => { setLeftTab('add'); setMobileSheet(s => (s === 'add' ? null : 'add')); setSelectedItemId(null); }, pressed: mobileSheet === 'add' },
                  { label: 'Layers', icon: <LayersIcon size={20} />, onClick: () => { setLeftTab('layers'); setMobileSheet(s => (s === 'layers' ? null : 'layers')); }, pressed: mobileSheet === 'layers' },
                  { label: 'Undo', icon: <UndoIcon size={20} />, onClick: undo, disabled: !canUndo },
                  { label: 'Redo', icon: <RedoIcon size={20} />, onClick: redo, disabled: !canRedo },
                ].map(tool => (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={tool.onClick}
                    disabled={tool.disabled}
                    aria-pressed={tool.pressed}
                    className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${tool.pressed ? 'text-accent' : 'text-ink-2'} disabled:text-ink-3 disabled:opacity-50`}
                  >
                    {tool.icon}
                    {tool.label}
                  </button>
                ))}
              </nav>
            </>
          )}

          <DragOverlay>
            {activeDragId ? (
              <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px] font-medium text-ink shadow-[var(--shadow-3)]">{dragLabel}</div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </CanvasContext.Provider>

      {libraryOpen && (
        <TemplateLibrary
          userTemplates={savedTemplates || []}
          previewData={fields.data}
          customFonts={customFonts}
          onLoad={loadTemplate}
          onDelete={id => setSavedTemplates?.(list => list.filter(t => t.id !== id))}
          onImport={imported => {
            const valid = imported.filter(t => t && typeof t.id === 'string' && typeof t.name === 'string' && Array.isArray(t.rows) && typeof t.maxWidth === 'number' && typeof t.tableProperties === 'object');
            let added = 0;
            setSavedTemplates?.(list => {
              const next = [...list];
              valid.forEach(t => {
                if (!next.some(existing => existing.id === t.id)) {
                  next.push(t);
                  added++;
                }
              });
              return next;
            });
            setTimeout(() => toast(added > 0 ? { message: `Imported ${added} template${added === 1 ? '' : 's'}.`, tone: 'success' } : { message: 'No new templates in that file. They may already be here.' }), 0);
          }}
          onClose={() => setLibraryOpen(false)}
        />
      )}
      {saveOpen && (
        <SaveTemplateModal
          onClose={() => setSaveOpen(false)}
          onSave={name => {
            setSavedTemplates?.(list => [...list, { id: `user-${Date.now()}`, name, rows, maxWidth, tableProperties }]);
            setSaveOpen(false);
            toast({ message: `Saved “${name}” to your templates.`, tone: 'success' });
          }}
        />
      )}
      {wysiwyg && (
        <WysiwygEditor
          initialContent={wysiwyg.content}
          onSave={content => {
            wysiwyg.onSave(content);
            setWysiwyg(null);
          }}
          onClose={() => setWysiwyg(null)}
        />
      )}
    </FieldProvider>
  );
}
