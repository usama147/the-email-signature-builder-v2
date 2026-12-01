import React, { useState } from 'react';
import { AppHeader, SINGLE_STEPS } from '../components/AppHeader';
import { TemplateGallery, useGalleryEntries } from '../components/TemplateGallery';
import { ConfirmDialog } from '../components/ui/Dialog';
import { ArrowRightIcon } from '../components/ui/icons';
import { projectTitle, useProject } from '../state/ProjectContext';
import { FIELDS, SAMPLE_DETAILS, fieldDef, hasAnyDetails } from '../utils/fields';
import { navigate } from '../utils/router';

export function DetailsPage() {
  const { project, builder, updateProject, applyTemplate, mappingKeys, savedTemplates, customFonts } = useProject();
  const entries = useGalleryEntries(savedTemplates);
  const [selectedId, setSelectedId] = useState<string>(() => project?.templateId && project.templateId !== 'blank' ? project.templateId : 'preset-classic');
  const [confirm, setConfirm] = useState<null | (() => void)>(null);

  if (!project) return null;
  const details = project.details;
  const setDetail = (key: string, value: string) => updateProject(p => ({ details: { ...p.details, [key]: value } }));
  const usingSample = !hasAnyDetails(details);
  const previewData = usingSample ? SAMPLE_DETAILS : details;
  const extraKeys = mappingKeys.filter(k => !fieldDef(k));
  const selected = entries.find(e => e.id === selectedId);

  const goToDesign = (templateId: string | null) => {
    const isSameDesign = builder.rows.length > 0 && project.templateId === (templateId ?? 'blank');
    const proceed = () => {
      if (!isSameDesign) applyTemplate(templateId ? entries.find(e => e.id === templateId)?.template ?? null : null);
      navigate('/me/design');
    };
    if (!isSameDesign && builder.rows.length > 0 && project.editedSinceTemplate) setConfirm(() => proceed);
    else proceed();
  };

  return (
    <>
      <AppHeader title={projectTitle(project)} steps={SINGLE_STEPS} current="/me/details" />
      <main className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-ink">Let’s make your signature</h1>
            <p className="mt-1.5 text-[15px] text-ink-2">Fill in what you want to show. Anything you leave blank won’t appear.</p>
          </div>
          <p className="text-[14px] text-ink-2">Making signatures for a whole team? <a href="#/">Use a spreadsheet instead</a></p>
        </div>

        <div className="mt-6 flex flex-wrap items-start gap-6">
          <section aria-labelledby="details-h" className="card flex w-full flex-col gap-4 p-6 lg:w-[420px] lg:flex-none">
            <h2 id="details-h" className="text-[17px] font-semibold text-ink">Your details</h2>
            {FIELDS.map(field => (
              <div key={field.key}>
                <label htmlFor={`d-${field.key}`} className="field-label">{field.label}</label>
                <input
                  id={`d-${field.key}`}
                  type={field.inputType}
                  className="input-field"
                  value={details[field.key] ?? ''}
                  onChange={e => setDetail(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  autoComplete={field.key === 'Name' ? 'name' : field.key === 'Email' ? 'email' : field.key === 'Phone' ? 'tel' : field.key === 'Title' ? 'organization-title' : field.key === 'Company' ? 'organization' : 'off'}
                  aria-describedby={field.help ? `d-${field.key}-help` : undefined}
                />
                {field.help && <p id={`d-${field.key}-help`} className="field-help">{field.help}</p>}
              </div>
            ))}
            {extraKeys.length > 0 && (
              <div className="flex flex-col gap-4 border-t border-line pt-4">
                <h3 className="text-[14px] font-semibold text-ink">Other details your design uses</h3>
                {extraKeys.map(key => (
                  <div key={key}>
                    <label htmlFor={`d-extra-${key}`} className="field-label">{key}</label>
                    <input id={`d-extra-${key}`} className="input-field" value={details[key] ?? ''} onChange={e => setDetail(key, e.target.value)} />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="tpl-h" className="flex min-w-0 flex-1 basis-[520px] flex-col gap-4">
            <div>
              <h2 id="tpl-h" className="text-[17px] font-semibold text-ink">Pick a starting design</h2>
              <p className="field-help !text-[13px]">
                {usingSample ? 'Showing example details until you type your own. ' : 'The previews use your details. '}
                You can change anything in the next step.
              </p>
            </div>
            <TemplateGallery selectedId={selectedId} onSelect={setSelectedId} data={previewData} savedTemplates={savedTemplates} customFonts={customFonts} />
            <div className="mt-2 flex flex-wrap justify-end gap-3">
              <button type="button" className="btn" onClick={() => goToDesign(null)}>Start from a blank page</button>
              <button type="button" className="btn btn-primary" onClick={() => goToDesign(selectedId)}>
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
