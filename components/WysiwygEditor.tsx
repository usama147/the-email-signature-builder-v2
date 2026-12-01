import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, ListUlIcon, ListOlIcon, LinkIcon, AlignLeftIcon, AlignCenterIcon, AlignRightIcon, TextColorIcon } from './icons';
import { Dialog } from './ui/Dialog';

interface WysiwygEditorProps {
  initialContent: string;
  onSave: (newContent: string) => void;
  onClose: () => void;
}

const TOOLS: { command: string; label: string; icon: React.ReactNode }[][] = [
  [
    { command: 'bold', label: 'Bold', icon: <BoldIcon /> },
    { command: 'italic', label: 'Italic', icon: <ItalicIcon /> },
    { command: 'underline', label: 'Underline', icon: <UnderlineIcon /> },
    { command: 'strikethrough', label: 'Strikethrough', icon: <StrikethroughIcon /> },
  ],
  [
    { command: 'insertUnorderedList', label: 'Bulleted list', icon: <ListUlIcon /> },
    { command: 'insertOrderedList', label: 'Numbered list', icon: <ListOlIcon /> },
  ],
  [
    { command: 'justifyLeft', label: 'Align left', icon: <AlignLeftIcon /> },
    { command: 'justifyCenter', label: 'Align center', icon: <AlignCenterIcon /> },
    { command: 'justifyRight', label: 'Align right', icon: <AlignRightIcon /> },
  ],
];

/**
 * Formatting for a text part. Uses the browser's built-in editing commands, which are old but still
 * work everywhere and produce the simple HTML email apps understand.
 */
export function WysiwygEditor({ initialContent, onSave, onClose }: WysiwygEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState('');
  const linkId = useId();

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = initialContent;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = useCallback(() => {
    const next: Record<string, boolean> = {};
    TOOLS.flat().forEach(t => {
      try {
        next[t.command] = document.queryCommandState(t.command);
      } catch {
        next[t.command] = false;
      }
    });
    setActive(next);
  }, []);

  useEffect(() => {
    const onSelection = () => {
      const selection = document.getSelection();
      if (selection && editorRef.current?.contains(selection.anchorNode)) refresh();
    };
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  }, [refresh]);

  const apply = (command: string, value: string | null = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value ?? undefined);
    refresh();
  };

  const startLink = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed || !editorRef.current?.contains(selection.anchorNode)) {
      setLinkError('Select the words you want to link first.');
      setLinkOpen(true);
      savedRange.current = null;
      return;
    }
    savedRange.current = selection.getRangeAt(0).cloneRange();
    setLinkError('');
    setLinkOpen(true);
  };

  const confirmLink = () => {
    if (!savedRange.current) {
      setLinkOpen(false);
      return;
    }
    const selection = window.getSelection();
    editorRef.current?.focus();
    selection?.removeAllRanges();
    selection?.addRange(savedRange.current);
    if (linkUrl.trim() && linkUrl.trim() !== 'https://') apply('createLink', linkUrl.trim());
    setLinkOpen(false);
    setLinkUrl('https://');
  };

  return (
    <Dialog
      title="Format text"
      onClose={onClose}
      size="lg"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={() => editorRef.current && onSave(editorRef.current.innerHTML)}>Save</button>
        </>
      }
    >
      <div className="overflow-hidden rounded-[10px] border border-line">
        <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 border-b border-line bg-subtle p-1.5">
          {TOOLS.map((group, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />}
              {group.map(tool => (
                <button
                  key={tool.command}
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => apply(tool.command)}
                  aria-label={tool.label}
                  title={tool.label}
                  aria-pressed={!!active[tool.command]}
                  className={`flex h-8 w-8 items-center justify-center rounded-md ${active[tool.command] ? 'bg-accent-soft text-accent-soft-ink' : 'text-ink-2 hover:bg-muted hover:text-ink'}`}
                >
                  {tool.icon}
                </button>
              ))}
            </React.Fragment>
          ))}
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          <button type="button" onMouseDown={e => e.preventDefault()} onClick={startLink} aria-label="Add a link" title="Add a link" className="flex h-8 w-8 items-center justify-center rounded-md text-ink-2 hover:bg-muted hover:text-ink">
            <LinkIcon />
          </button>
          <label title="Text color" className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-ink-2 hover:bg-muted hover:text-ink">
            <span className="sr-only">Text color</span>
            <input type="color" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={e => apply('foreColor', e.target.value)} />
            <TextColorIcon />
          </label>
        </div>
        {linkOpen && (
          <div className="flex flex-wrap items-end gap-2 border-b border-line bg-surface p-3">
            {linkError ? (
              <p className="field-help !mt-0 flex-1" role="alert">{linkError}</p>
            ) : (
              <div className="min-w-[200px] flex-1">
                <label htmlFor={linkId} className="field-label">Link address</label>
                <input
                  id={linkId}
                  className="input-field"
                  value={linkUrl}
                  autoFocus
                  onChange={e => setLinkUrl(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      confirmLink();
                    }
                  }}
                />
              </div>
            )}
            <button type="button" className="btn btn-sm" onClick={() => setLinkOpen(false)}>{linkError ? 'OK' : 'Cancel'}</button>
            {!linkError && <button type="button" className="btn btn-sm btn-primary" onClick={confirmLink}>Add link</button>}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Text"
          className="prose min-h-[200px] max-w-none bg-[#FFFFFF] p-4 text-[#1F2937] focus:outline-none"
          style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 14 }}
        />
      </div>
    </Dialog>
  );
}
