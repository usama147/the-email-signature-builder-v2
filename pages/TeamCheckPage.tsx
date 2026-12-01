import React, { useMemo } from 'react';
import { AppHeader, TEAM_STEPS } from '../components/AppHeader';
import { DataTable } from '../components/DataTable';
import { PersonSwitcher } from './DesignPage';
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon } from '../components/ui/icons';
import { projectTitle, useProject } from '../state/ProjectContext';
import { autoMatchColumn, displayNameFor, fieldLabel, matchFor } from '../utils/fields';
import { generateSignatureHtml, resolveMappings } from '../utils/htmlGenerator';
import { checkReadiness } from '../utils/readiness';
import { navigate } from '../utils/router';

const FIXED = '__fixed__';

export function TeamCheckPage() {
  const { project, builder, mappingKeys, updateProject, rowData, customFonts } = useProject();

  const index = project?.csv ? Math.min(project.previewRow, project.csv.rows.length - 1) : 0;
  const data = project?.csv ? rowData(index) : null;
  const { html, resolved } = useMemo(() => {
    const rows = data ? resolveMappings(builder.rows, data, { pruneEmpty: true }) : builder.rows;
    return { resolved: rows, html: generateSignatureHtml(rows, builder.maxWidth, builder.tableProperties, customFonts) };
  }, [data, builder, customFonts]);
  const readiness = useMemo(() => checkReadiness(resolved, html), [resolved, html]);

  if (!project) return null;
  const csv = project.csv;
  const header = <AppHeader title={projectTitle(project)} steps={TEAM_STEPS} current="/team/check" />;

  if (!csv) {
    return (
      <>
        {header}
        <main className="mx-auto max-w-[640px] px-4 pt-16 text-center">
          <h1 className="text-[22px] font-semibold text-ink">Upload your spreadsheet first</h1>
          <p className="mt-2 text-ink-2">This step matches your design to your spreadsheet’s columns.</p>
          <a href="#/team/data" className="btn btn-primary mt-6">Go to “Your team”</a>
        </main>
      </>
    );
  }

  const setMatch = (key: string, value: { column?: string; fixed?: string }) =>
    updateProject(p => ({ fieldMatch: { ...p.fieldMatch, [key]: value } }));

  const autoCount = mappingKeys.filter(k => autoMatchColumn(k, csv.headers)).length;
  const missing: string[] = [];
  if (data) {
    mappingKeys.forEach(k => {
      if (!(data[k] || '').trim()) missing.push(fieldLabel(k));
    });
  }
  const firstName = data ? displayNameFor(data, 'This person').split(' ')[0] : 'This person';

  return (
    <>
      {header}
      <main className="mx-auto w-full max-w-[1360px] px-4 pb-16 pt-8 sm:px-6">
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-ink">Check the details</h1>
        <p className="mt-1.5 text-[15px] text-ink-2">Make sure each part of the signature uses the right column, and look through a few people.</p>

        <div className="mt-6 flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-1 basis-[600px] flex-col gap-5">
            <section aria-labelledby="match-h" className="card p-5">
              <h2 id="match-h" className="text-[15px] font-semibold text-ink">Match each part to a column</h2>
              <p className="field-help !text-[13px]">
                {mappingKeys.length === 0
                  ? 'This design doesn’t use any spreadsheet details yet. Select a text in the editor and choose “Or fill from”.'
                  : `We matched ${autoCount} of ${mappingKeys.length} by their names. Check them, and fill in anything we couldn’t match.`}
              </p>
              <div className="mt-3 flex flex-col">
                {mappingKeys.map(key => {
                  const m = matchFor(key, csv.headers, project.fieldMatch);
                  const selectId = `match-${key}`;
                  return (
                    <div key={key} className="grid grid-cols-1 items-center gap-2 border-t border-line py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] sm:gap-4">
                      <label htmlFor={selectId} className="font-medium text-ink">{fieldLabel(key)}</label>
                      <div className="flex flex-col gap-2">
                        <select
                          id={selectId}
                          className="select-field"
                          value={m.column ?? FIXED}
                          onChange={e => setMatch(key, e.target.value === FIXED ? { fixed: m.fixed ?? '' } : { column: e.target.value })}
                        >
                          {csv.headers.map(h => <option key={h} value={h}>{h}</option>)}
                          <option value={FIXED}>No column: the same for everyone…</option>
                        </select>
                        {!m.column && (
                          <input
                            aria-label={`${fieldLabel(key)} for everyone`}
                            className="input-field"
                            value={m.fixed ?? ''}
                            placeholder="Leave empty to leave it out"
                            onChange={e => setMatch(key, { fixed: e.target.value })}
                          />
                        )}
                      </div>
                      {m.column ? (
                        <span className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--success)' }}><CheckIcon size={14} strokeWidth={2.25} /> From “{m.column}”</span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--warning)' }}><AlertIcon size={14} /> {m.fixed ? 'Same for everyone' : 'Left out for everyone'}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section aria-labelledby="data-h" className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <h2 id="data-h" className="text-[15px] font-semibold text-ink">{csv.fileName}</h2>
                <a href="#/team/data" className="text-[13px]">Replace file</a>
              </div>
              <DataTable headers={csv.headers} rows={csv.rows} currentRow={index} caption="Your spreadsheet" onRowSelect={i => updateProject({ previewRow: i })} />
            </section>
          </div>

          <section aria-labelledby="prev-h" className="card flex w-full flex-col gap-4 p-4 lg:sticky lg:top-[73px] lg:w-[500px] lg:flex-none">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="prev-h" className="text-[15px] font-semibold text-ink">Preview</h2>
              <PersonSwitcher />
            </div>
            <div className="paper overflow-x-auto px-5 py-6">
              <div dangerouslySetInnerHTML={{ __html: html }} />
            </div>
            {missing.length > 0 && (
              <div className="notice notice-warning !py-2.5">
                <AlertIcon size={16} className="mt-0.5 flex-none" />
                <span>{firstName} has no {missing.join(', ').toLowerCase()} in the spreadsheet, so {missing.length === 1 ? 'it’s' : 'they’re'} left out.</span>
              </div>
            )}
            {readiness.problems.map(p => (
              <div key={p} className="notice notice-warning !py-2.5"><AlertIcon size={16} className="mt-0.5 flex-none" /><span>{p}</span></div>
            ))}
            <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
              <button type="button" className="btn" onClick={() => navigate('/team/design')}><ArrowLeftIcon /> Back to design</button>
              <button type="button" className="btn btn-primary" onClick={() => navigate('/team/get')}>
                Create {csv.rows.length} {csv.rows.length === 1 ? 'signature' : 'signatures'} <ArrowRightIcon />
              </button>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
