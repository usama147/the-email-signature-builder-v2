import React, { useId, useMemo, useRef, useState } from 'react';
import { AppHeader, SINGLE_STEPS } from '../components/AppHeader';
import { ClientSteps } from '../components/ClientSteps';
import { ConfirmDialog } from '../components/ui/Dialog';
import { useToast } from '../components/ui/Toast';
import { AlertIcon, ArrowLeftIcon, CheckIcon, CodeIcon, DuplicateIcon, DownloadIcon, InfoIcon } from '../components/ui/icons';
import { projectTitle, useProject } from '../state/ProjectContext';
import { buildDetailsData, fieldLabel } from '../utils/fields';
import { generateSignatureHtml, resolveMappings } from '../utils/htmlGenerator';
import { parseHtmlToState } from '../utils/htmlParser';
import { checkReadiness } from '../utils/readiness';
import { copyRichHtml, copyText, downloadFile, toFileSlug } from '../utils/clipboard';
import { navigate } from '../utils/router';

const wrapDocument = (html: string, title: string) =>
  `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;

export function ExportPage() {
  const { project, builder, setBuilder, mappingKeys, customFonts, setCustomFonts, clearProject } = useProject();
  const toast = useToast();
  const previewRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [editable, setEditable] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const codeId = useId();

  const { html, resolved, emptyFields } = useMemo(() => {
    const details = project?.details ?? {};
    const data = buildDetailsData(details, mappingKeys);
    const rows = resolveMappings(builder.rows, data, { pruneEmpty: true });
    return {
      resolved: rows,
      html: generateSignatureHtml(rows, builder.maxWidth, builder.tableProperties, customFonts),
      emptyFields: mappingKeys.filter(k => !(details[k] || '').trim()),
    };
  }, [project?.details, builder, mappingKeys, customFonts]);

  const readiness = useMemo(() => checkReadiness(resolved, html), [resolved, html]);

  if (!project) return null;
  const ready = readiness.problems.length === 0;
  const fileBase = toFileSlug(project.details.Name || '', 'email-signature');

  const copySignature = async () => {
    const ok = await copyRichHtml(html, previewRef.current);
    if (ok) {
      setCopied(true);
      toast({ message: 'Copied. Now paste it into your email app’s signature box.', tone: 'success' });
    } else {
      toast({ message: 'Your browser blocked copying. Try Download .html file instead.', tone: 'error' });
    }
  };

  const applyCode = () => {
    if (code === null) return;
    try {
      const { builderState, customFonts: parsedFonts } = parseHtmlToState(code);
      setBuilder(current => ({ ...current, ...builderState }));
      if (parsedFonts.length) setCustomFonts(current => [...current, ...parsedFonts.filter(f => !current.some(c => c.rawCss && c.rawCss === f.rawCss))]);
      setCode(null);
      toast({ message: 'Applied your HTML changes. Undo in the editor brings the old design back.', tone: 'success' });
    } catch (e: any) {
      toast({ message: `That HTML couldn’t be read: ${e?.message || 'the structure isn’t one this app made.'}`, tone: 'error' });
    }
  };

  return (
    <>
      <AppHeader
        title={projectTitle(project)}
        steps={SINGLE_STEPS}
        current="/me/get"
        right={
          <a href="#/me/design" className="btn hidden sm:inline-flex">
            <ArrowLeftIcon /> Back to design
          </a>
        }
      />
      <main className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-8 sm:px-6">
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-ink">Get your signature</h1>
        <p className="mt-1.5 text-[15px] text-ink-2">Copy it, then paste it into your email app’s signature settings.</p>

        <div className="mt-6 flex flex-wrap items-start gap-6">
          <section aria-label="Your signature" className="flex min-w-0 flex-1 basis-[560px] flex-col gap-4">
            {ready ? (
              <div className="notice notice-success">
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full" style={{ background: 'var(--success)', color: 'var(--surface)' }}><CheckIcon size={16} strokeWidth={2.5} /></span>
                <div>
                  <p className="font-semibold">Ready to paste</p>
                  <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                    <li>No placeholders left</li>
                    <li>Icons are images, so Gmail and Outlook show them</li>
                    <li>{builder.maxWidth <= 600 ? 'Fits a standard email width' : `${builder.maxWidth} px wide`}</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="notice notice-warning" role="alert">
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full" style={{ background: 'var(--warning-chip)' }}><AlertIcon size={16} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{readiness.problems.length === 1 ? 'One thing to fix first' : `${readiness.problems.length} things to fix first`}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {readiness.problems.map(p => <li key={p}>{p}</li>)}
                  </ul>
                </div>
                <a href="#/me/design" className="btn btn-sm flex-none self-center">Fix in the editor</a>
              </div>
            )}

            {emptyFields.length > 0 && (
              <div className="notice notice-info items-center">
                <InfoIcon size={18} className="flex-none" />
                <p className="flex-1">Left out because they’re empty: {emptyFields.map(fieldLabel).join(', ')}.</p>
                <a href="#/me/details" className="btn btn-sm flex-none">Fill them in</a>
              </div>
            )}

            <div className="paper overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#EEF0F3] px-6 py-2.5 text-[12px] text-[#5F6672]">
                <span>Preview</span>
                <span>{builder.maxWidth} px wide</span>
              </div>
              <div className="overflow-x-auto px-6 pb-9 pt-7">
                <div ref={previewRef} dangerouslySetInnerHTML={{ __html: html }} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary btn-lg" onClick={copySignature} style={copied ? { background: 'var(--success)', borderColor: 'var(--success)' } : undefined}>
                {copied ? <CheckIcon /> : <DuplicateIcon />}
                {copied ? 'Copied' : 'Copy signature'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={async () => toast(await copyText(html) ? { message: 'Copied the HTML code.', tone: 'success' } : { message: 'Your browser blocked copying.', tone: 'error' })}
              >
                <CodeIcon /> Copy HTML code
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => downloadFile(wrapDocument(editable ? generateSignatureHtml(resolved, builder.maxWidth, builder.tableProperties, customFonts, true) : html, 'Email signature'), `${fileBase}.html`, 'text/html')}
              >
                <DownloadIcon /> Download .html file
              </button>
            </div>
            <p className="field-help !mt-0 !text-[13px]">“Copy signature” copies it with its formatting, ready to paste. Only use the HTML code if your email app asks for code.</p>

            <details className="card px-5 py-4">
              <summary className="cursor-pointer text-[14px] font-medium text-ink">More options</summary>
              <div className="mt-4 flex flex-col gap-5">
                <label className="flex items-start gap-2 text-[14px] text-ink-2">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--primary)]" checked={editable} onChange={e => setEditable(e.target.checked)} />
                  <span>Let me change the text in the downloaded file<span className="block text-[12px] text-ink-3">Open the file in a browser and click any text to edit it. Links can’t be clicked in that file.</span></span>
                </label>
                {readiness.notes.length > 0 && (
                  <div>
                    <h3 className="text-[14px] font-semibold text-ink">Good to know</h3>
                    <ul className="mt-2 flex flex-col gap-2">
                      {readiness.notes.map(n => (
                        <li key={n.id} className="text-[13px] text-ink-2"><span className="font-medium text-ink">{n.title}:</span> {n.message}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <h3 className="text-[14px] font-semibold text-ink">Edit the HTML code</h3>
                  {code === null ? (
                    <>
                      <p className="field-help">For people who know HTML. Your changes become the new design, and links to your details are replaced by the text itself.</p>
                      <button type="button" className="btn btn-sm mt-2" onClick={() => setCode(html)}><CodeIcon /> Edit code</button>
                    </>
                  ) : (
                    <>
                      <label htmlFor={codeId} className="sr-only">HTML code</label>
                      <textarea id={codeId} className="input-field mt-2 h-64 font-mono text-[12px]" spellCheck={false} value={code} onChange={e => setCode(e.target.value)} />
                      <div className="mt-2 flex gap-2">
                        <button type="button" className="btn btn-sm btn-primary" onClick={applyCode}>Apply changes</button>
                        <button type="button" className="btn btn-sm" onClick={() => setCode(null)}>Cancel</button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </details>
          </section>

          <aside className="flex w-full flex-col gap-4 lg:w-[420px] lg:flex-none">
            <ClientSteps />
            <section aria-labelledby="later-h" className="card px-5 py-4">
              <h2 id="later-h" className="text-[14px] font-semibold text-ink">Changing it later</h2>
              <p className="field-help !text-[13px]">Your design is saved in this browser. Come back any time, edit it, and copy it again.</p>
              <button type="button" className="btn btn-sm btn-quiet btn-danger -ml-2 mt-2" onClick={() => setConfirmNew(true)}>Start a new signature</button>
            </section>
          </aside>
        </div>
      </main>
      {confirmNew && (
        <ConfirmDialog
          title="Start a new signature?"
          message="This clears your current design and details from this browser. Copy or download this one first if you still need it."
          confirmLabel="Clear and start new"
          danger
          onCancel={() => setConfirmNew(false)}
          onConfirm={() => {
            setConfirmNew(false);
            clearProject();
            navigate('/');
          }}
        />
      )}
    </>
  );
}
