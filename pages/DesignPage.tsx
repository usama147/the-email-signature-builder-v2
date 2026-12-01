import React, { useCallback, useMemo } from 'react';
import { parseHtmlToState } from '../utils/htmlParser';
import { AppHeader, SINGLE_STEPS, TEAM_STEPS } from '../components/AppHeader';
import { SignatureBuilder } from '../components/SignatureBuilder';
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon, RedoIcon, UndoIcon } from '../components/ui/icons';
import { FieldContextValue, defaultFieldOptions } from '../state/FieldContext';
import { projectTitle, useProject } from '../state/ProjectContext';
import { displayNameFor, fieldLabel } from '../utils/fields';
import { navigate } from '../utils/router';
import { PRESETS } from '../presets';

/** Steps through the spreadsheet so you can check the design with each person's details. */
export function PersonSwitcher() {
  const { project, updateProject, rowData } = useProject();
  if (!project?.csv || project.csv.rows.length === 0) return null;
  const count = project.csv.rows.length;
  const index = Math.min(project.previewRow, count - 1);
  const name = displayNameFor(rowData(index), `Person ${index + 1}`);
  const go = (i: number) => updateProject({ previewRow: Math.max(0, Math.min(count - 1, i)) });
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Preview person">
      <button type="button" className="btn btn-sm btn-icon" aria-label="Previous person" disabled={index === 0} onClick={() => go(index - 1)}>
        <ChevronLeftIcon />
      </button>
      <span className="min-w-[120px] max-w-[200px] truncate px-1 text-center text-[13px] text-ink-2" aria-live="polite">
        <span className="font-medium text-ink">{name}</span> · {index + 1} of {count}
      </span>
      <button type="button" className="btn btn-sm btn-icon" aria-label="Next person" disabled={index >= count - 1} onClick={() => go(index + 1)}>
        <ChevronRightIcon />
      </button>
    </div>
  );
}

export function DesignPage() {
  const ctx = useProject();
  const { project, builder, setBuilder, undo, redo, canUndo, canRedo, previewData, updateProject, applyTemplate } = ctx;

  const fields: FieldContextValue = useMemo(() => ({
    mode: project?.mode ?? 'single',
    data: previewData,
    options: defaultFieldOptions(project?.csv?.headers),
    setFieldValue: project?.mode === 'single' ? (key, value) => updateProject(p => ({ details: { ...p.details, [key]: value } })) : undefined,
    labelFor: fieldLabel,
  }), [project?.mode, project?.csv?.headers, previewData, updateProject]);

  const { setCustomFonts } = ctx;
  const applyHtml = useCallback((html: string): string | null => {
    try {
      const { builderState, customFonts: parsedFonts } = parseHtmlToState(html);
      setBuilder(current => ({ ...current, ...builderState }));
      if (parsedFonts.length) setCustomFonts(current => [...current, ...parsedFonts.filter(f => !current.some(c => c.rawCss && c.rawCss === f.rawCss))]);
      return null;
    } catch (e: any) {
      return `That HTML couldn’t be read: ${e?.message || 'its structure isn’t one this app made.'}`;
    }
  }, [setBuilder, setCustomFonts]);

  if (!project) return null;
  const isTeam = project.mode === 'bulk';
  const templateName = PRESETS.find(p => p.id === project.templateId)?.name;

  return (
    <>
      <AppHeader
        title={projectTitle(project)}
        steps={isTeam ? TEAM_STEPS : SINGLE_STEPS}
        current={isTeam ? '/team/design' : '/me/design'}
        right={
          <>
            <button type="button" className="btn btn-quiet btn-icon hidden lg:inline-flex" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (⌘Z)">
              <UndoIcon />
            </button>
            <button type="button" className="btn btn-quiet btn-icon hidden lg:inline-flex" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (⇧⌘Z)">
              <RedoIcon />
            </button>
            <button type="button" className="btn btn-primary ml-1" onClick={() => navigate(isTeam ? '/team/check' : '/me/get')} disabled={builder.rows.length === 0}>
              <span className="hidden sm:inline">{isTeam ? 'Next: check' : 'Get signature'}</span>
              <span className="sm:hidden">Next</span>
              <ArrowRightIcon />
            </button>
          </>
        }
      />
      <SignatureBuilder
        mode={project.mode}
        builderState={builder}
        setBuilderState={setBuilder}
        undo={undo}
        redo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        savedColors={ctx.savedColors}
        setSavedColors={ctx.setSavedColors}
        customFonts={ctx.customFonts}
        setCustomFonts={ctx.setCustomFonts}
        fields={fields}
        savedTemplates={ctx.savedTemplates}
        setSavedTemplates={ctx.setSavedTemplates}
        onLoadTemplate={applyTemplate}
        toolbarStart={isTeam ? <PersonSwitcher /> : undefined}
        personLabel={isTeam && previewData ? displayNameFor(previewData, 'this person') : undefined}
        onApplyHtml={isTeam ? undefined : applyHtml}
        templateLabel={templateName && !project.editedSinceTemplate ? <span className="hidden text-[12px] text-ink-3 xl:inline">{templateName}</span> : undefined}
      />
    </>
  );
}
