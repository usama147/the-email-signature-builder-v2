import React, { useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ui/Dialog';
import { ArrowRightIcon, SheetIcon, UserIcon, UsersIcon } from '../components/ui/icons';
import { projectTitle, useProject } from '../state/ProjectContext';
import { CreationMode } from '../types';
import { navigate } from '../utils/router';

const timeAgo = (ms: number) => {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

export function HomePage() {
  const { project, builder, startProject } = useProject();
  const [pendingMode, setPendingMode] = useState<CreationMode | null>(null);
  const hasWork = !!project && (builder.rows.length > 0 || Object.values(project.details).some(Boolean) || !!project.csv);

  const start = (mode: CreationMode) => {
    startProject(mode);
    navigate(mode === 'single' ? '/me/details' : '/team/data');
  };

  const choose = (mode: CreationMode) => {
    if (hasWork) setPendingMode(mode);
    else start(mode);
  };

  const resume = () => {
    if (!project) return;
    if (project.mode === 'single') navigate(builder.rows.length ? '/me/design' : '/me/details');
    else navigate(project.csv ? (builder.rows.length ? '/team/design' : '/team/data') : '/team/data');
  };

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-[1040px] px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
        <h1 className="max-w-[640px] text-[30px] font-bold leading-tight tracking-[-0.01em] text-ink sm:text-[38px]">
          An email signature that looks right in every inbox
        </h1>
        <p className="mt-3 max-w-[560px] text-[16px] text-ink-2">
          Pick a design, fill in your details, and paste it into Gmail, Outlook or Apple Mail. Works for one person or a whole team.
        </p>

        {hasWork && project && (
          <section aria-labelledby="resume-h" className="card mt-8 flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="min-w-0">
              <h2 id="resume-h" className="text-[15px] font-semibold text-ink">Pick up where you left off</h2>
              <p className="mt-0.5 text-[13px] text-ink-2">
                {projectTitle(project)} · edited {timeAgo(project.updatedAt)}
              </p>
            </div>
            <button type="button" className="btn btn-primary" onClick={resume}>
              Continue <ArrowRightIcon />
            </button>
          </section>
        )}

        <h2 className="sr-only">Start something new</h2>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <button type="button" onClick={() => choose('single')} className="card group flex flex-col items-start gap-3 p-6 text-left transition-colors hover:border-line-strong">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-ink"><UserIcon size={22} /></span>
            <span className="text-[18px] font-semibold text-ink">Just for me</span>
            <span className="text-[14px] text-ink-2">Fill in your details, choose a design and copy your signature. Takes about two minutes.</span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent">Make my signature <ArrowRightIcon size={16} /></span>
          </button>
          <button type="button" onClick={() => choose('bulk')} className="card group flex flex-col items-start gap-3 p-6 text-left transition-colors hover:border-line-strong">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-ink"><UsersIcon size={22} /></span>
            <span className="text-[18px] font-semibold text-ink">For my team</span>
            <span className="text-[14px] text-ink-2">Upload a spreadsheet with everyone’s details and get a matching signature for each person.</span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent">Use a spreadsheet <ArrowRightIcon size={16} /></span>
          </button>
        </div>

        <section aria-labelledby="how-h" className="mt-12 grid grid-cols-1 gap-6 border-t border-line pt-8 sm:grid-cols-3">
          <h2 id="how-h" className="sr-only">How it works</h2>
          {[
            { n: 1, t: 'Choose a design', d: 'Start from a template and change anything: text, colors, layout.' },
            { n: 2, t: 'Fill it in', d: 'Type your details, or match your spreadsheet’s columns for a team.' },
            { n: 3, t: 'Paste it in', d: 'Copy it with one click and follow the steps for your email app.' },
          ].map(s => (
            <div key={s.n} className="flex gap-3">
              <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-inset text-[13px] font-semibold text-ink-2">{s.n}</span>
              <div>
                <h3 className="text-[14px] font-semibold text-ink">{s.t}</h3>
                <p className="mt-0.5 text-[13px] text-ink-2">{s.d}</p>
              </div>
            </div>
          ))}
        </section>
        <p className="mt-8 flex items-center gap-2 text-[12px] text-ink-3">
          <SheetIcon size={14} /> Everything stays in this browser. Nothing you type is uploaded.
        </p>
      </main>

      {pendingMode && (
        <ConfirmDialog
          title="Start something new?"
          message={`This replaces “${projectTitle(project)}”. If you want to keep that design, go back and use “Save as template” in the editor first.`}
          confirmLabel="Start new"
          danger
          onCancel={() => setPendingMode(null)}
          onConfirm={() => {
            const mode = pendingMode;
            setPendingMode(null);
            start(mode);
          }}
        />
      )}
    </>
  );
}
