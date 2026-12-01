import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { BuilderState, CompatibilityStatus, CreationMode, CustomFont } from '../types';
import { generateSignatureHtml, resolveMappings } from '../utils/htmlGenerator';
import { checkCompatibility } from '../utils/compatibilityChecker';
import { checkReadiness } from '../utils/readiness';
import { copyText } from '../utils/clipboard';
import { useToast } from './ui/Toast';
import { AlertIcon, CheckIcon, CodeIcon, DuplicateIcon, InfoIcon } from './ui/icons';

interface PreviewPanelProps {
  builder: BuilderState;
  customFonts: CustomFont[];
  data: Record<string, string> | null;
  mode: CreationMode;
  /** Who the preview is filled in for, in bulk mode. */
  personLabel?: string;
  /** Turns edited HTML back into the design. Not offered when the HTML is filled in from a spreadsheet row. */
  onApplyHtml?: (html: string) => string | null;
}

type Tab = 'preview' | 'html' | 'checks';

/** The finished signature exactly as it will be sent, its HTML code, and the email-app checks. */
export function PreviewPanel({ builder, customFonts, data, mode, personLabel, onApplyHtml }: PreviewPanelProps) {
  const [tab, setTab] = useState<Tab>('preview');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const codeId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { html, problems, results } = useMemo(() => {
    const rows = data ? resolveMappings(builder.rows, data, { pruneEmpty: true }) : builder.rows;
    const output = generateSignatureHtml(rows, builder.maxWidth, builder.tableProperties, customFonts);
    return { html: output, problems: checkReadiness(rows, output).problems, results: checkCompatibility(output) };
  }, [builder, customFonts, data]);

  // While editing, the textarea is the source of truth; otherwise it follows the design.
  useEffect(() => {
    if (!editing) setDraft(html);
  }, [html, editing]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const onCodeChange = (value: string) => {
    setDraft(value);
    if (!onApplyHtml) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setError(onApplyHtml(value)), 600);
  };

  const issues = problems.length + results.filter(r => r.status === CompatibilityStatus.Poor && r.id !== 'border-radius').length;
  const tabs: { id: Tab; label: string }[] = [
    { id: 'preview', label: 'Email preview' },
    { id: 'html', label: 'HTML code' },
    { id: 'checks', label: issues ? `Checks (${issues})` : 'Checks' },
  ];

  return (
    <section aria-label="Preview and code" className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="seg" role="tablist" aria-label="Preview">
          {tabs.map(t => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="seg-btn" onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-ink-3">
          {mode === 'bulk' && personLabel ? `Filled in for ${personLabel}` : 'Exactly what gets copied'}
        </span>
      </div>

      {tab === 'preview' && (
        <div className="p-3 sm:p-4" role="tabpanel">
          <div className="paper overflow-x-auto px-5 py-6">
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      )}

      {tab === 'html' && (
        <div className="flex flex-col gap-2 p-3 sm:p-4" role="tabpanel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] text-ink-3">
              {onApplyHtml
                ? editing
                  ? 'Changes update the design as you type. Links to your details become plain text.'
                  : 'Edit the code directly if you know HTML.'
                : 'Filled in with one person’s details, so it can’t be edited here. Change the design instead.'}
            </p>
            <div className="flex gap-1">
              {onApplyHtml && !editing && (
                <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
                  <CodeIcon /> Edit code
                </button>
              )}
              {editing && (
                <button type="button" className="btn btn-sm" onClick={() => { setEditing(false); setError(null); }}>
                  Done editing
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm"
                onClick={async () => toast((await copyText(editing ? draft : html)) ? { message: 'Copied the HTML code.', tone: 'success' } : { message: 'Your browser blocked copying.', tone: 'error' })}
              >
                <DuplicateIcon /> Copy code
              </button>
            </div>
          </div>
          <label htmlFor={codeId} className="sr-only">HTML code</label>
          <textarea
            id={codeId}
            className="h-72 w-full resize-y rounded-[10px] border p-3 font-mono text-[12px] leading-relaxed"
            style={{ background: '#0F172A', color: '#E2E8F0', borderColor: '#1E293B' }}
            value={editing ? draft : html}
            readOnly={!editing}
            spellCheck={false}
            onChange={e => onCodeChange(e.target.value)}
          />
          {error && (
            <p className="notice notice-warning !py-2" role="alert">
              <AlertIcon size={16} className="mt-0.5 flex-none" /> {error}
            </p>
          )}
        </div>
      )}

      {tab === 'checks' && (
        <ul className="flex flex-col gap-2 p-3 sm:p-4" role="tabpanel">
          {problems.map(p => (
            <li key={p} className="notice notice-warning !py-2.5"><AlertIcon size={16} className="mt-0.5 flex-none" /><span>{p}</span></li>
          ))}
          {results.filter(r => r.id !== 'responsive-max-width').map(r => {
            const good = r.status === CompatibilityStatus.Good;
            const poor = r.status === CompatibilityStatus.Poor;
            return (
              <li key={`${r.id}-${r.title}`} className={`notice ${good ? 'notice-success' : poor ? 'notice-warning' : 'notice-info'} !py-2.5`}>
                {good ? <CheckIcon size={16} className="mt-0.5 flex-none" /> : poor ? <AlertIcon size={16} className="mt-0.5 flex-none" /> : <InfoIcon size={16} className="mt-0.5 flex-none" />}
                <span><span className="font-semibold">{r.title}.</span> {r.message}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
