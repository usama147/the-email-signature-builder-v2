import React, { useId, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { AppHeader, TEAM_STEPS } from '../components/AppHeader';
import { ClientSteps } from '../components/ClientSteps';
import { HtmlPreview } from '../components/TemplatePreview';
import { SingleSignatureEditor } from '../components/SingleSignatureEditor';
import { useToast } from '../components/ui/Toast';
import { AlertIcon, CodeIcon, DownloadIcon, DuplicateIcon, PencilIcon } from '../components/ui/icons';
import { projectTitle, useProject } from '../state/ProjectContext';
import { displayNameFor } from '../utils/fields';
import { generateSignatureHtml, resolveMappings } from '../utils/htmlGenerator';
import { checkReadiness } from '../utils/readiness';
import { copyRichHtml, copyText, downloadFile, toFileSlug } from '../utils/clipboard';

interface Person {
  index: number;
  name: string;
  email: string;
  html: string;
  editableHtml: () => string;
  problems: string[];
}

export function TeamResultsPage() {
  const { project, builder, rowData, customFonts, setCustomFonts, savedColors, setSavedColors } = useProject();
  const toast = useToast();
  const [edited, setEdited] = useState<Record<number, string>>({});
  const [editing, setEditing] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [editableFiles, setEditableFiles] = useState(false);
  const [zipping, setZipping] = useState(false);
  const searchId = useId();

  const people: Person[] = useMemo(() => {
    if (!project?.csv) return [];
    return project.csv.rows.map((_, index) => {
      const data = rowData(index);
      const rows = resolveMappings(builder.rows, data, { pruneEmpty: true });
      const html = generateSignatureHtml(rows, builder.maxWidth, builder.tableProperties, customFonts);
      return {
        index,
        name: displayNameFor(data, `Person ${index + 1}`),
        email: data.Email || '',
        html,
        editableHtml: () => generateSignatureHtml(rows, builder.maxWidth, builder.tableProperties, customFonts, true),
        problems: checkReadiness(rows, html).problems,
      };
    });
  }, [project?.csv, rowData, builder, customFonts]);

  if (!project) return null;
  const header = <AppHeader title={projectTitle(project)} steps={TEAM_STEPS} current="/team/get" />;
  if (!project.csv) {
    return (
      <>
        {header}
        <main className="mx-auto max-w-[640px] px-4 pt-16 text-center">
          <h1 className="text-[22px] font-semibold text-ink">Upload your spreadsheet first</h1>
          <a href="#/team/data" className="btn btn-primary mt-6">Go to “Your team”</a>
        </main>
      </>
    );
  }

  const htmlFor = (p: Person) => edited[p.index] ?? p.html;
  const q = query.trim().toLowerCase();
  const shown = q ? people.filter(p => p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)) : people;
  const withProblems = people.filter(p => p.problems.length > 0 && edited[p.index] === undefined).length;

  const downloadAll = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      const used = new Set<string>();
      people.forEach(p => {
        const base = toFileSlug(p.name, `signature-${p.index + 1}`);
        let file = `${base}.html`;
        for (let n = 2; used.has(file); n++) file = `${base}-${n}.html`;
        used.add(file);
        // People edited one by one keep their edits; the editable option only applies to the others.
        const body = edited[p.index] ?? (editableFiles ? p.editableHtml() : p.html);
        zip.file(file, `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${p.name}</title>\n</head>\n<body>\n${body}\n</body>\n</html>\n`);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadFile(blob, `${toFileSlug(projectTitle(project), 'signatures')}.zip`, 'application/zip');
    } catch {
      toast({ message: 'The zip file couldn’t be made. Please try again.', tone: 'error' });
    } finally {
      setZipping(false);
    }
  };

  const editingPerson = editing !== null ? people[editing] : null;

  return (
    <>
      {header}
      <main className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-ink">{people.length} {people.length === 1 ? 'signature' : 'signatures'} ready</h1>
            <p className="mt-1.5 text-[15px] text-ink-2">Copy each one, or download them all and send each person their file.</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <button type="button" className="btn btn-primary btn-lg" onClick={downloadAll} disabled={zipping}>
              <DownloadIcon /> {zipping ? 'Making the zip…' : 'Download all (.zip)'}
            </button>
            <label className="flex items-center gap-2 text-[13px] text-ink-2">
              <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={editableFiles} onChange={e => setEditableFiles(e.target.checked)} />
              Let people change the text in their file
            </label>
          </div>
        </div>

        {withProblems > 0 && (
          <div className="notice notice-warning mt-5">
            <AlertIcon size={16} className="mt-0.5 flex-none" />
            <span>{withProblems} {withProblems === 1 ? 'signature needs' : 'signatures need'} a look. They’re marked below. <a href="#/team/check">Check the matches</a> or edit them one by one.</span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-start gap-6">
          <section aria-labelledby="list-h" className="flex min-w-0 flex-1 basis-[600px] flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="list-h" className="text-[15px] font-semibold text-ink">Everyone</h2>
              <div className="w-full sm:w-64">
                <label htmlFor={searchId} className="sr-only">Find a person</label>
                <input id={searchId} type="search" className="input-field" placeholder="Find a person" value={query} onChange={e => setQuery(e.target.value)} />
              </div>
            </div>
            {shown.length === 0 && <p className="notice notice-info">No one matches “{query}”.</p>}
            <ul className="flex flex-col gap-3">
              {shown.map(p => (
                <li key={p.index} className="card flex flex-col gap-4 p-4 md:flex-row md:items-start">
                  <div className="md:w-44 md:flex-none">
                    <p className="truncate text-[14px] font-semibold text-ink">{p.name}</p>
                    {p.email && <p className="truncate text-[12px] text-ink-3">{p.email}</p>}
                    {edited[p.index] !== undefined && <p className="mt-1 text-[12px] font-medium text-accent">Edited</p>}
                    {p.problems.length > 0 && edited[p.index] === undefined && (
                      <p className="mt-1 flex items-start gap-1 text-[12px] font-medium" style={{ color: 'var(--warning)' }} title={p.problems.join(' ')}>
                        <AlertIcon size={13} className="mt-0.5 flex-none" /> Needs a look
                      </p>
                    )}
                  </div>
                  <div className="paper min-w-0 flex-1 px-4 py-4">
                    <HtmlPreview html={htmlFor(p)} width={builder.maxWidth || 520} />
                  </div>
                  <div className="flex flex-wrap gap-2 md:w-40 md:flex-none md:flex-col">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={async () => toast((await copyRichHtml(htmlFor(p))) ? { message: `Copied ${p.name}’s signature.`, tone: 'success' } : { message: 'Your browser blocked copying.', tone: 'error' })}
                    >
                      <DuplicateIcon /> Copy signature
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={async () => toast((await copyText(htmlFor(p))) ? { message: `Copied ${p.name}’s HTML code.`, tone: 'success' } : { message: 'Your browser blocked copying.', tone: 'error' })}
                    >
                      <CodeIcon /> Copy HTML
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => setEditing(p.index)} aria-label={`Edit ${p.name}’s signature`}>
                      <PencilIcon /> Edit
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <aside className="flex w-full flex-col gap-4 lg:sticky lg:top-[73px] lg:w-[400px] lg:flex-none">
            <ClientSteps />
            <p className="px-1 text-[12px] text-ink-3">Send these steps along with each person’s file. They open the file in a browser, select the signature, copy it, and paste it in.</p>
          </aside>
        </div>
      </main>
      {editingPerson && (
        <SingleSignatureEditor
          personName={editingPerson.name}
          initialHtml={htmlFor(editingPerson)}
          onCancel={() => setEditing(null)}
          onSave={html => {
            setEdited(current => ({ ...current, [editingPerson.index]: html }));
            setEditing(null);
            toast({ message: `Saved ${editingPerson.name}’s signature.`, tone: 'success' });
          }}
          savedColors={savedColors}
          setSavedColors={setSavedColors}
          customFonts={customFonts}
          setCustomFonts={setCustomFonts}
        />
      )}
    </>
  );
}
