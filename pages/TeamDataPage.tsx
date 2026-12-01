import React, { useId, useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import { AppHeader, TEAM_STEPS } from '../components/AppHeader';
import { DataTable, countEmptyCells } from '../components/DataTable';
import { TemplateGallery, useGalleryEntries } from '../components/TemplateGallery';
import { ConfirmDialog } from '../components/ui/Dialog';
import { useToast } from '../components/ui/Toast';
import { AlertIcon, ArrowRightIcon, DownloadIcon, SheetIcon, UploadIcon } from '../components/ui/icons';
import { projectTitle, useProject } from '../state/ProjectContext';
import { FIELDS, SAMPLE_DETAILS, buildRowData } from '../utils/fields';
import { downloadFile } from '../utils/clipboard';
import { navigate } from '../utils/router';

const EXAMPLE_CSV = [
  'Name,Title,Company,Phone,Email,Website,LinkedIn,Instagram,Photo',
  'Amara Okafor,Head of Partnerships,Northwind Studio,+1 (555) 014-2290,amara@northwind.example,northwind.example,linkedin.com/in/amara-okafor,,',
  'Daniel Reyes,Product Designer,Northwind Studio,+1 (555) 014-7731,daniel@northwind.example,northwind.example,linkedin.com/in/danielreyes,,',
].join('\n');

export function TeamDataPage() {
  const { project, builder, updateProject, applyTemplate, savedTemplates, customFonts } = useProject();
  const toast = useToast();
  const entries = useGalleryEntries(savedTemplates);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(() => project?.templateId && project.templateId !== 'blank' ? project.templateId : 'preset-classic');
  const [confirm, setConfirm] = useState<null | (() => void)>(null);
  const batchId = useId();

  const csv = project?.csv ?? null;
  const previewData = useMemo(() => {
    if (!csv || csv.rows.length === 0) return SAMPLE_DETAILS;
    return buildRowData(csv.rows[0], FIELDS.map(f => f.key), csv.headers, project?.fieldMatch ?? {});
  }, [csv, project?.fieldMatch]);

  if (!project) return null;

  const readFile = (file: File) => {
    if (!/\.(csv|txt)$/i.test(file.name) && file.type !== 'text/csv') {
      toast({ message: 'That isn’t a CSV file. In Excel or Google Sheets, use File › Download › CSV.', tone: 'error' });
      return;
    }
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: h => h.trim(),
      complete: results => {
        const headers = (results.meta.fields || []).filter(Boolean);
        const rows = results.data.filter(r => Object.values(r).some(v => v && String(v).trim()));
        if (headers.length === 0 || rows.length === 0) {
          toast({ message: 'No people found in that file. The first row should be column names, with one person per row after it.', tone: 'error' });
          return;
        }
        updateProject(p => ({
          csv: { fileName: file.name, headers, rows },
          batchName: p.batchName || file.name.replace(/\.(csv|txt)$/i, ''),
          previewRow: 0,
          fieldMatch: {},
        }));
        toast({ message: `Found ${rows.length} ${rows.length === 1 ? 'person' : 'people'} in ${file.name}.`, tone: 'success' });
      },
      error: () => toast({ message: 'That file couldn’t be read. Try saving it as CSV again.', tone: 'error' }),
    });
  };

  const goToDesign = () => {
    const isSameDesign = builder.rows.length > 0 && project.templateId === selectedId;
    const proceed = () => {
      if (!isSameDesign) applyTemplate(entries.find(e => e.id === selectedId)?.template ?? null);
      navigate('/team/design');
    };
    if (!isSameDesign && builder.rows.length > 0 && project.editedSinceTemplate) setConfirm(() => proceed);
    else proceed();
  };

  const emptyCells = csv ? countEmptyCells(csv.headers, csv.rows) : 0;
  const selected = entries.find(e => e.id === selectedId);

  return (
    <>
      <AppHeader title={projectTitle(project)} steps={TEAM_STEPS} current="/team/data" />
      <main className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-8 sm:px-6">
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-ink">Add your team</h1>
        <p className="mt-1.5 text-[15px] text-ink-2">Upload a spreadsheet with one person per row, then pick a design.</p>

        <div className="mt-6 flex flex-wrap items-start gap-6">
          <div className="flex w-full flex-col gap-4 lg:w-[520px] lg:flex-none">
            {!csv ? (
              <section aria-labelledby="upload-h" className="card p-6">
                <h2 id="upload-h" className="text-[17px] font-semibold text-ink">Your spreadsheet</h2>
                <div
                  onDragOver={e => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) readFile(file);
                  }}
                  className="mt-4 flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center"
                  style={{ borderColor: dragOver ? 'var(--primary)' : 'var(--border-color-heavy)', background: dragOver ? 'var(--primary-soft)' : 'var(--surface-secondary)' }}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-ink"><SheetIcon size={22} /></span>
                  <p className="text-[14px] text-ink-2">Drag a CSV file here, or</p>
                  <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()}>
                    <UploadIcon /> Choose a file
                  </button>
                  <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) readFile(file);
                    e.target.value = '';
                  }} />
                </div>
                <ul className="mt-4 list-disc space-y-1 pl-5 text-[13px] text-ink-2">
                  <li>The first row holds column names, like Name, Title and Email.</li>
                  <li>From Excel or Google Sheets, use File › Download › CSV.</li>
                  <li>Column names don’t need to match exactly. You can check the matches later.</li>
                </ul>
                <button type="button" className="btn btn-sm btn-quiet -ml-2 mt-3" onClick={() => downloadFile(EXAMPLE_CSV, 'signature-example.csv', 'text/csv')}>
                  <DownloadIcon /> Download an example spreadsheet
                </button>
              </section>
            ) : (
              <section aria-labelledby="data-h" className="card overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: 'var(--success-surface)', color: 'var(--success)' }}><SheetIcon /></span>
                  <div className="min-w-0 flex-1">
                    <h2 id="data-h" className="truncate text-[15px] font-semibold text-ink">{csv.fileName}</h2>
                    <p className="text-[12px] text-ink-3">{csv.rows.length} {csv.rows.length === 1 ? 'person' : 'people'} · {csv.headers.length} columns</p>
                  </div>
                  {emptyCells > 0 && (
                    <span className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--warning)' }}><AlertIcon size={14} /> {emptyCells} empty {emptyCells === 1 ? 'cell' : 'cells'}</span>
                  )}
                  <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>Replace file</button>
                  <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) readFile(file);
                    e.target.value = '';
                  }} />
                </div>
                <DataTable headers={csv.headers} rows={csv.rows} maxRows={50} caption="Your spreadsheet" />
                <p className="border-t border-line px-4 py-2.5 text-[13px] text-ink-2">Where a cell is empty, that part is left out of the person’s signature.</p>
              </section>
            )}
            <div className="card p-5">
              <label htmlFor={batchId} className="field-label">Name for this batch (optional)</label>
              <input id={batchId} className="input-field" value={project.batchName} placeholder="Sales team, March" onChange={e => updateProject({ batchName: e.target.value })} />
              <p className="field-help">Used for the download file name.</p>
            </div>
          </div>

          <section aria-labelledby="tpl-h" className="flex min-w-0 flex-1 basis-[480px] flex-col gap-4">
            <div>
              <h2 id="tpl-h" className="text-[17px] font-semibold text-ink">Pick a starting design</h2>
              <p className="field-help !text-[13px]">{csv ? 'The previews use the first person in your spreadsheet.' : 'Showing example details until you upload your spreadsheet.'} You can change anything in the next step.</p>
            </div>
            <TemplateGallery selectedId={selectedId} onSelect={setSelectedId} data={previewData} savedTemplates={savedTemplates} customFonts={customFonts} />
            <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
              {!csv && <p className="text-[13px] text-ink-3">Upload your spreadsheet to continue.</p>}
              <button type="button" className="btn btn-primary" disabled={!csv} onClick={goToDesign}>
                {builder.rows.length > 0 && project.templateId === selectedId ? 'Back to my design' : `Continue with ${selected?.name ?? 'this design'}`}
                <ArrowRightIcon />
              </button>
            </div>
          </section>
        </div>
      </main>
      {confirm && (
        <ConfirmDialog
          title="Switch to a different design?"
          message="The changes you made in the editor will be replaced. You can still get them back with Undo (⌘Z) in the editor."
          confirmLabel="Switch design"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const run = confirm;
            setConfirm(null);
            run();
          }}
        />
      )}
    </>
  );
}
