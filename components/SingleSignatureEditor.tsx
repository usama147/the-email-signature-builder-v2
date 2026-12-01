import React, { useCallback, useMemo, useReducer, useState } from 'react';
import { createPortal } from 'react-dom';
import { SignatureBuilder } from './SignatureBuilder';
import { parseHtmlToState } from '../utils/htmlParser';
import { BuilderState, CustomFont } from '../types';
import { generateSignatureHtml } from '../utils/htmlGenerator';
import { defaultFieldOptions } from '../state/FieldContext';
import { fieldLabel } from '../utils/fields';
import { RedoIcon, UndoIcon } from './ui/icons';

interface SingleSignatureEditorProps {
  personName: string;
  initialHtml: string;
  onSave: (newHtml: string) => void;
  onCancel: () => void;
  savedColors: string[];
  setSavedColors: (updater: React.SetStateAction<string[]>) => void;
  customFonts: CustomFont[];
  setCustomFonts: (updater: React.SetStateAction<CustomFont[]>) => void;
}

type History = { past: BuilderState[]; present: BuilderState; future: BuilderState[] };

function reducer(h: History, action: { type: 'set'; updater: React.SetStateAction<BuilderState> } | { type: 'undo' } | { type: 'redo' }): History {
  if (action.type === 'undo') return h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h;
  if (action.type === 'redo') return h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h;
  const next = typeof action.updater === 'function' ? action.updater(h.present) : action.updater;
  return next === h.present ? h : { past: [...h.past, h.present].slice(-100), present: next, future: [] };
}

/** Edits one person's finished signature on its own, without changing the shared design. */
export function SingleSignatureEditor({ personName, initialHtml, onSave, onCancel, savedColors, setSavedColors, customFonts, setCustomFonts }: SingleSignatureEditorProps) {
  const parsed = useMemo(() => {
    try {
      return { ok: true as const, ...parseHtmlToState(initialHtml) };
    } catch (e: any) {
      return { ok: false as const, message: e?.message || 'This signature couldn’t be opened in the editor.' };
    }
  }, [initialHtml]);
  const [history, dispatch] = useReducer(reducer, { past: [], present: parsed.ok ? parsed.builderState : { rows: [], maxWidth: 520, tableProperties: { border: 0, cellSpacing: 0 } }, future: [] });
  const [fonts, setFonts] = useState<CustomFont[]>(() => {
    if (!parsed.ok) return customFonts;
    return [...customFonts, ...parsed.customFonts.filter(f => !customFonts.some(c => c.rawCss && c.rawCss === f.rawCss))];
  });
  const setBuilder = useCallback((updater: React.SetStateAction<BuilderState>) => dispatch({ type: 'set', updater }), []);
  const fields = useMemo(() => ({ mode: 'single' as const, data: null, options: defaultFieldOptions(), labelFor: fieldLabel }), []);

  const save = () => {
    setCustomFonts(fonts);
    onSave(generateSignatureHtml(history.present.rows, history.present.maxWidth, history.present.tableProperties, fonts));
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-app" role="dialog" aria-modal="true" aria-label={`Edit ${personName}’s signature`}>
      <header className="flex h-[57px] flex-none items-center gap-3 border-b border-line bg-surface px-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold text-ink">Editing {personName}’s signature</h2>
          <p className="hidden text-[12px] text-ink-3 sm:block">Changes here only affect this person.</p>
        </div>
        <button type="button" className="btn btn-quiet btn-icon" onClick={() => dispatch({ type: 'undo' })} disabled={!history.past.length} aria-label="Undo"><UndoIcon /></button>
        <button type="button" className="btn btn-quiet btn-icon" onClick={() => dispatch({ type: 'redo' })} disabled={!history.future.length} aria-label="Redo"><RedoIcon /></button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={!parsed.ok}>Save</button>
      </header>
      {parsed.ok ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SignatureBuilder
            mode="single"
            builderState={history.present}
            setBuilderState={setBuilder}
            undo={() => dispatch({ type: 'undo' })}
            redo={() => dispatch({ type: 'redo' })}
            canUndo={history.past.length > 0}
            canRedo={history.future.length > 0}
            savedColors={savedColors}
            setSavedColors={setSavedColors}
            customFonts={fonts}
            setCustomFonts={setFonts}
            fields={fields}
            onApplyHtml={html => {
              try {
                setBuilder(current => ({ ...current, ...parseHtmlToState(html).builderState }));
                return null;
              } catch (e: any) {
                return `That HTML couldn’t be read: ${e?.message || 'its structure isn’t one this app made.'}`;
              }
            }}
          />
        </div>
      ) : (
        <div className="mx-auto max-w-lg p-10 text-center">
          <p className="text-[15px] font-semibold text-ink">This signature couldn’t be opened in the editor</p>
          <p className="mt-2 text-ink-2">{parsed.message}</p>
        </div>
      )}
    </div>,
    document.body
  );
}
